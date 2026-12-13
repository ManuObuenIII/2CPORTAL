# Builds ../app/Board.html (board.src.html + the logo rule from ../app/Index.html) and the browser test pages
# test.html (driver app) and boardtest.html (office board): the real page + mocks + Code.gs + bridge.
# Edit board.src.html, never ../app/Board.html (it is generated).
import re
APP='../app/'
idx=open(APP+'Index.html').read()
rule=re.search(r'\.logo2c \{[^\n]*\}', idx).group(0)
src=open('board.src.html').read()
assert '.logo2c { /*LOGO*/ }' in src
open(APP+'Board.html','w').write(src.replace('.logo2c { /*LOGO*/ }', rule))
code=open(APP+'Code.gs').read()
# In the test pages the server code and the page script share one global scope, so function names must not clash
names=lambda js: set(re.findall(r'^(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(',js,re.M))
for f in ['Index.html','Board.html']:
    h=open(APP+f).read(); clash=names(code)&names(h[h.rindex('<script>'):])
    assert not clash, (f, clash)
def build(src,out):
    html=open(APP+src).read()
    inject='<script src="mock.js"></script><script src="seed.js"></script><script>'+code.replace('</script>','<\\/script>')+'</script><script src="bridge.js"></script>\n'
    i=html.rindex('<script>')
    open(out,'w').write(html[:i]+inject+html[i:])
build('Index.html','test.html')
build('Board.html','boardtest.html')
print('built')
