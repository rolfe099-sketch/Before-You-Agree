"""Maintainer preflight. Compare public snapshots with locally fetched refs/pull/*/head."""
import subprocess
from community import ROOT, SOURCE, read, require, unique
import json


def check():
    snapshots=read(ROOT/'website/reviews.json')
    tasks=read(SOURCE/'tasks.json')
    for key,snap in snapshots.items():
        if key not in tasks:
            continue
        number=tasks[key]['pr']
        ref=f'refs/remotes/origin/review-pages/{number}'
        head=subprocess.check_output(['git','rev-parse','--verify',ref],cwd=ROOT,text=True).strip()
        require(snap['pr']==number and head==snap['head'], f'PR #{number} changed. Recheck the latest draft.')
        contents=subprocess.check_output(['git','show',f'{head}:community/findings/{key}.json'],cwd=ROOT)
        require(json.loads(contents,object_pairs_hook=unique)==snap['proposal'], f'Proposal differs for {key}')
        print(f'#{number} {key} matches {head[:8]}')


if __name__=='__main__':
    check()
