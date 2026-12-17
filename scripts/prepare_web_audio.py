import concurrent.futures as cf
import json
import subprocess
from collections import defaultdict
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
AUDIO_IN = ROOT / 'audio'
PUBLIC = ROOT / 'public'
AUDIO_OUT = PUBLIC / 'audio_mp3'

TARGET_RMS_DB = -21.0
MAX_PEAK_LINEAR = 0.89125  # -1.0 dBFS ceiling

# Five balanced sets: each has 2 Textrol + 1 Instruct DSD + 1 Instruct RP = 4 sentences (~48 clips, ~8-10 min)
SETS = [
    {
        'set_id': 1,
        'items': [
            ('textrol', 'textrol_0252'),
            ('textrol', 'textrol_0588'),
            ('instructttseval', 'DSD_en_585'),
            ('instructttseval', 'RP_en_341'),
        ],
    },
    {
        'set_id': 2,
        'items': [
            ('textrol', 'textrol_0583'),
            ('textrol', 'textrol_0236'),
            ('instructttseval', 'DSD_en_613'),
            ('instructttseval', 'RP_en_21'),
        ],
    },
    {
        'set_id': 3,
        'items': [
            ('textrol', 'textrol_0444'),
            ('textrol', 'textrol_0385'),
            ('instructttseval', 'DSD_en_84'),
            ('instructttseval', 'RP_en_720'),
        ],
    },
    {
        'set_id': 4,
        'items': [
            ('textrol', 'textrol_0434'),
            ('textrol', 'textrol_0232'),
            ('instructttseval', 'DSD_en_797'),
            ('instructttseval', 'RP_en_234'),
        ],
    },
    {
        'set_id': 5,
        'items': [
            ('textrol', 'textrol_0251'),
            ('textrol', 'textrol_0225'),
            ('instructttseval', 'DSD_en_693'),
            ('instructttseval', 'RP_en_17'),
        ],
    },
]

# Reference-conditioned systems on InstructTTSEval (those with Sim-MOS in Table 2)
SIM_MOS_SYSTEMS = {'mani24', 'mani6', 'mani4', 'cv', 'emo', 'off24', 'native_pocket'}

SYSTEM_DISPLAY = {
    'gt': 'Ground Truth',
    'mani24': 'ManiTTS-24L (Ours)',
    'mani6': 'ManiTTS-6L (Ours)',
    'mani4': 'ManiTTS-4L (Ours)',
    'cv': 'Fun-CosyVoice3-0.5B-2512',
    'emo': 'EmoVoice (0.5B)',
    'vox': 'VoxInstruct',
    'parler': 'Parler-TTS Mini',
    'controlspeech_prompttts': 'ControlSpeech-PromptTTS',
    'controlspeech_promptstyle': 'ControlSpeech-PromptStyle',
    'promptttspp': 'PromptTTS++',
    'off24': 'ManiTTS-24L Style-Off',
    'native_pocket': 'Native Pocket-TTS 6L',
}


def compute_system_gains():
    """Compute a constant gain (dB) per (benchmark, system) so all systems share a fair baseline
    listening level while preserving relative energy/loudness variation across sentences."""
    rms_lists = defaultdict(list)
    for bm in ('textrol', 'instructttseval'):
        for wav in sorted((AUDIO_IN / bm).glob('*/*.wav')):
            x, _ = sf.read(str(wav), dtype='float32', always_2d=True)
            m = x.mean(axis=1)
            rms_db = float(20.0 * np.log10(np.sqrt(np.mean(m ** 2) + 1e-12) + 1e-12))
            rms_lists[(bm, wav.stem)].append(rms_db)

    gains_db = {}
    for key, vals in rms_lists.items():
        mean_db = float(np.mean(vals))
        gains_db[key] = TARGET_RMS_DB - mean_db
    return gains_db


def transcode_one(args):
    src_wav, dst_mp3, gain_db = args
    dst_mp3.parent.mkdir(parents=True, exist_ok=True)
    x, sr = sf.read(str(src_wav), dtype='float32', always_2d=True)
    mono = x.mean(axis=1)
    gain_lin = 10.0 ** (gain_db / 20.0)
    y = mono * gain_lin
    peak = float(np.max(np.abs(y)))
    if peak > MAX_PEAK_LINEAR:
        y = y * (MAX_PEAK_LINEAR / peak)
    dur_s = round(len(y) / sr, 2)

    tmp_wav = dst_mp3.with_suffix('.tmp.wav')
    sf.write(str(tmp_wav), y, sr, subtype='PCM_16')
    cmd = [
        'ffmpeg', '-y', '-loglevel', 'error',
        '-i', str(tmp_wav),
        '-ac', '1', '-ar', '24000',
        '-codec:a', 'libmp3lame', '-b:a', '128k',
        str(dst_mp3),
    ]
    subprocess.run(cmd, check=True)
    tmp_wav.unlink(missing_ok=True)
    return str(dst_mp3.relative_to(PUBLIC)), dur_s, dst_mp3.stat().st_size


def main():
    manifest = json.loads((ROOT / 'manifest.json').read_text())
    gains = compute_system_gains()

    tasks = []
    for bm in ('textrol', 'instructttseval'):
        for wav in sorted((AUDIO_IN / bm).glob('*/*.wav')):
            rel = wav.relative_to(AUDIO_IN)
            dst = (AUDIO_OUT / rel).with_suffix('.mp3')
            tasks.append((wav, dst, gains[(bm, wav.stem)]))

    print(f'Transcoding {len(tasks)} WAV files with per-system loudness alignment -> 128 kbps MP3...')
    durations = {}
    total_bytes = 0
    with cf.ThreadPoolExecutor(max_workers=8) as pool:
        for rel_mp3, dur_s, nbytes in pool.map(transcode_one, tasks):
            durations[rel_mp3] = dur_s
            total_bytes += nbytes
    print(f'Done! Total MP3 size: {total_bytes / 1e6:.2f} MB across {len(tasks)} files.')

    # Build lookup by (benchmark, id)
    lookup = {}
    for bm in ('textrol', 'instructttseval'):
        for item in manifest[bm]:
            lookup[(bm, item['id'])] = item

    # Validate set coverage (all 20 items covered exactly once)
    seen = set()
    for s in SETS:
        for pair in s['items']:
            assert pair in lookup, f'Missing {pair}'
            assert pair not in seen, f'Duplicate {pair}'
            seen.add(pair)
    assert len(seen) == 20

    # Build public/test_config.json (system names intentionally kept clean; UI never displays them to raters)
    items_cfg = {}
    for (bm, iid), item in lookup.items():
        clips = []
        ref_mp3 = None
        for sys_id, rel_wav in item['audio'].items():
            rel_mp3 = 'audio_mp3/' + str(Path(rel_wav).relative_to('audio').with_suffix('.mp3'))
            if sys_id == 'neutral_ref':
                ref_mp3 = rel_mp3
                continue
            clips.append({
                'sys': sys_id,
                'url': rel_mp3,
                'dur': durations[rel_mp3],
                'rate_sim': (bm == 'instructttseval' and sys_id in SIM_MOS_SYSTEMS),
            })

        items_cfg[f'{bm}:{iid}'] = {
            'key': f'{bm}:{iid}',
            'benchmark': bm,
            'id': iid,
            'tier': item['tier'],
            'gender': item['gender'],
            'text': item['text'],
            'style_prompt': item['style_prompt'],
            'ref_url': ref_mp3,
            'ref_dur': durations.get(ref_mp3) if ref_mp3 else None,
            'clips': clips,
        }

    cfg = {
        'version': 'v1-20261217',
        'title': 'Instruction-Following TTS Listening Evaluation (MOS)',
        'sets': [
            {
                'set_id': s['set_id'],
                'item_keys': [f'{bm}:{iid}' for bm, iid in s['items']],
            }
            for s in SETS
        ],
        'items': items_cfg,
        'systems': SYSTEM_DISPLAY,
        'sim_mos_systems': sorted(SIM_MOS_SYSTEMS),
    }

    PUBLIC.mkdir(parents=True, exist_ok=True)
    (PUBLIC / 'test_config.json').write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Wrote {PUBLIC / "test_config.json"} ({len(items_cfg)} items, {len(SETS)} sets)')


if __name__ == '__main__':
    main()
