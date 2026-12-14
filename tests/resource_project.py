"""Use the native Windows launcher and a generated 250-file project."""
from resource_usage import *
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)/'fixture 250'
        for i in range(250):
            f=folder/('pkg%02d'%(i//16))/('tower%03d.py'%i)
            f.parent.mkdir(exist_ok=True,parents=True)
            f.write_text(''.join(f'def room{j}(x):\n    return x + {j}\n\n' for j in range(16)))
        with native(W.parent,folder) as (b,root):
            b.size(1520,910)
            assert b.js('city.length===250 && data.files.reduce((n,f)=>n+f.rooms.length-1,0)===4000')
            for mode in ['Balanced','Saver']:
                b.js('reset();applyDisplay(presets.'+mode+')')
                b.wait('!writing&&!dirty')
                measure(b,root,mode+' 250 idle')
                b.js('$("ride").click()')
                measure(b,root,mode+' 250 ride')
