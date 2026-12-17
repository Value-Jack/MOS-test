"""Analyze exported MOS results (JSON / CSV / backup JSON folder) and print paper-ready
Mean ± 95% CI tables (Student-t) and LaTeX rows for Table 1 (Textrol) & Table 2 (InstructTTSEval).

Usage:
  python3 scripts/analyze_results.py mos_results_2026-12-18.json
  python3 scripts/analyze_results.py mos_ratings_2026-12-18.csv --include-flagged
"""
import argparse
import csv
import json
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy import stats

ROOT = Path(__file__).resolve().parents[1]

T_ORDER = [
    'gt', 'promptttspp', 'controlspeech_prompttts', 'controlspeech_promptstyle',
    'parler', 'vox', 'cv', 'emo', 'mani24', 'mani6', 'mani4',
]
I_ORDER = [
    'gt', 'native_pocket', 'off24', 'promptttspp', 'controlspeech_prompttts',
    'controlspeech_promptstyle', 'parler', 'vox', 'cv', 'emo', 'mani24', 'mani6', 'mani4',
]


def load_ratings(path: Path):
    if path.is_dir():
        rows = []
        for f in sorted(path.glob('*.json')):
            rows.extend(load_ratings(f))
        return rows

    if path.suffix.lower() == '.csv':
        with path.open(encoding='utf-8-sig') as f:
            raw = list(csv.DictReader(f))
        out = []
        for r in raw:
            out.append({
                'submission_id': r['submission_id'],
                'qc_flag': r.get('qc_flag', 'ok'),
                'benchmark': r['benchmark'],
                'item_id': r['item_id'],
                'system_id': r['system_id'],
                'is_repeat': int(r.get('is_repeat', 0)),
                'n_mos': int(r['n_mos']),
                's_mos': int(r['s_mos']),
                'sim_mos': int(r['sim_mos']) if r.get('sim_mos') not in ('', None, 'None') else None,
            })
        return out

    data = json.loads(path.read_text(encoding='utf-8'))
    if 'ratings' in data and 'submissions' in data:
        return data['ratings']
    if 'ratings' in data:
        # Single fallback backup JSON from browser
        sid = data.get('rater_id', path.stem)
        return [
            {
                'submission_id': sid,
                'qc_flag': 'ok',
                'benchmark': r['benchmark'],
                'item_id': r['item_id'],
                'system_id': r['system_id'],
                'is_repeat': int(bool(r.get('is_repeat'))),
                'n_mos': int(r['n_mos']),
                's_mos': int(r['s_mos']),
                'sim_mos': int(r['sim_mos']) if r.get('sim_mos') is not None else None,
            }
            for r in data['ratings']
        ]
    raise ValueError(f'Unrecognized input format: {path}')


def mean_ci95(vals):
    n = len(vals)
    if n == 0:
        return None
    arr = np.asarray(vals, dtype=float)
    m = float(arr.mean())
    if n == 1:
        return m, 0.0, n
    se = float(arr.std(ddof=1) / np.sqrt(n))
    t_crit = float(stats.t.ppf(0.975, df=n - 1))
    return m, t_crit * se, n


def fmt(res):
    if res is None:
        return '--'
    return f'{res[0]:.2f} ± {res[1]:.2f}'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('input_path', type=Path, help='Exported CSV, JSON, or directory of backup JSON files')
    ap.add_argument('--include-flagged', action='store_true', help='Include submissions whose qc_flag != ok')
    args = ap.parse_args()

    cfg = json.loads((ROOT / 'public/test_config.json').read_text(encoding='utf-8'))
    sys_names = cfg['systems']

    rows = load_ratings(args.input_path)
    subs_all = {r['submission_id'] for r in rows}
    if not args.include_flagged:
        rows = [r for r in rows if r.get('qc_flag', 'ok') == 'ok']
    rows = [r for r in rows if not r.get('is_repeat', 0)]
    subs_kept = {r['submission_id'] for r in rows}

    print(f'Submissions kept: {len(subs_kept)} / {len(subs_all)} (non-repeat ratings: {len(rows)})')

    for bm, order, has_sim in [
        ('textrol', T_ORDER, False),
        ('instructttseval', I_ORDER, True),
    ]:
        print(f'\n================ {bm.upper()} ================')
        by_sys = defaultdict(lambda: {'n': [], 's': [], 'sim': []})
        for r in rows:
            if r['benchmark'] != bm:
                continue
            by_sys[r['system_id']]['n'].append(r['n_mos'])
            by_sys[r['system_id']]['s'].append(r['s_mos'])
            if r['sim_mos'] is not None:
                by_sys[r['system_id']]['sim'].append(r['sim_mos'])

        header = f"{'System':30s} | {'n':>4s} | {'N-MOS':>12s} | {'S-MOS':>12s}" + (f" | {'Sim-MOS':>12s}" if has_sim else '')
        print(header)
        print('-' * len(header))
        for s in order:
            d = by_sys[s]
            nr, sr, simr = mean_ci95(d['n']), mean_ci95(d['s']), mean_ci95(d['sim'])
            n_cnt = nr[2] if nr else 0
            line = f"{sys_names.get(s, s):30s} | {n_cnt:4d} | {fmt(nr):>12s} | {fmt(sr):>12s}"
            if has_sim:
                line += f" | {fmt(simr):>12s}"
            print(line)

        print('\nLaTeX MOS columns (N-MOS & S-MOS' + (' & Sim-MOS' if has_sim else '') + '):')
        for s in order:
            d = by_sys[s]
            nr, sr, simr = mean_ci95(d['n']), mean_ci95(d['s']), mean_ci95(d['sim'])
            def ltx(x):
                return '--' if x is None else f'${x[0]:.2f} \\pm {x[1]:.2f}$'
            cols = [ltx(nr), ltx(sr)] + ([ltx(simr)] if has_sim else [])
            print(f"  {sys_names.get(s, s):30s}: {' & '.join(cols)}")


if __name__ == '__main__':
    main()
