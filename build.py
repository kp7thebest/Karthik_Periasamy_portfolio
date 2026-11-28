"""Build the single self-contained index.html from src/ + assets/.
Usage:  python3 build.py            -> writes ./index.html (what Vercel serves)
        python3 build.py out.html   -> writes somewhere else
"""
import base64, re, sys, os
ROOT=os.path.dirname(os.path.abspath(__file__))
src=ROOT+'/src/'
A=ROOT+'/assets'
page=open(src+'page.html').read()
css=open(src+'style.css').read()
app=open(src+'app.js').read()
intro=open(src+'intro.js').read()
text=open(src+'text.js').read()
loader=open(A+'/vendor/GLTFLoader.js').read()
svgs=open(src+'svgs.txt').read().split('\n=====\n')
assert len(svgs)==4

ICON_MAIL='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M3 6.5l9 6.5 9-6.5"/></svg>'
ICON_IN='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 10.5V17M7 7.2v.1M11 17v-3.6a2.4 2.4 0 0 1 4.8 0V17"/></svg>'
ICON_GH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6 0C6.7 2.7 5.6 3 5.6 3a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.2 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>'

INT=[
 ('<path d="M8 8h8v8H8z"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6M6 4v2M18 4v2M6 18v2M18 18v2"/>','Semiconductor Devices','What the transistor is actually doing underneath the model card.'),
 ('<path d="M2 12c2.5 0 2.5-7 5-7s2.5 14 5 14 2.5-7 5-7 2.5 3 5 3"/>','Analog IC Design','Transistor-level circuits, where the answer is a waveform rather than a bit.'),
 ('<path d="M4 6h6v5H4zM14 13h6v5h-6zM10 8.5h4v7"/><path d="M2 8.5h2M20 15.5h2"/>','RTL &amp; Digital Design','Describing a machine in SystemVerilog and watching it turn into cells.'),
 ('<path d="M3 5h18v14H3z"/><path d="M7 12l3 3 7-7"/>','Verification &amp; Validation','Treating a design as wrong until a testbench and a coverage number say otherwise.'),
 ('<circle cx="6" cy="6" r="2.4"/><circle cx="18" cy="7" r="2.4"/><circle cx="12" cy="17" r="2.4"/><path d="M7.8 7.4l2.6 7.6M16.4 9l-3 6.2M8.2 6.4h7.4"/>','Applied Machine Learning','Models that have to earn their place against a simpler baseline.'),
 ('<path d="M3 20V4"/><path d="M3 17c4 0 5-9 9-9s5 5 9 5"/><circle cx="12" cy="8" r="1.8"/>','Optimization Algorithms','Swarms, gradients and constraints pointed at objectives that pay for themselves.'),
 ('<path d="M3 20h18"/><path d="M5 20V9M10 20V5M15 20v-7M20 20v-11"/>','Statistical Modelling','Fitting distributions to messy measured data, then testing how well the fit holds.'),
 ('<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>','Sustainable Energy Management','Solar, wind, tariffs and storage — the economics on top of the physics.'),
]
ints=''.join('        <div class="irow"><svg viewBox="0 0 24 24" aria-hidden="true">%s</svg><h3>%s</h3><p>%s</p></div>\n'%x for x in INT)

PH=[('1','Karthik Periasamy sitting cross-legged on the helipad marking at Birla Gliding Club, Pilani','Helicopter impersonator at Birla Gliding Club, Pilani'),
    ('2','Karthik Periasamy playing drums and octapad under stage lights','Behind the kit'),
    ('3','Portrait of Karthik Periasamy outdoors','I need a haircut'),
    ('4','Karthik Periasamy with friends at the BITS Pilani campus sign','Last exam (now a paper airplane)'),
    ('5','Karthik Periasamy standing in front of a mountain lake','Considerably colder')]
def img(n):
    return 'data:image/jpeg;base64,'+base64.b64encode(open(A+'/photos/%s.jpg'%n,'rb').read()).decode()
photos=''.join('          <figure class="shot"><img src="%s" alt="%s" loading="lazy" decoding="async" draggable="false"><figcaption>%s</figcaption></figure>\n'%(img(n),a,c) for n,a,c in PH)

h=page
h=h.replace('<!--STYLE-->','<style>\n'+css+'\n</style>')
h=h.replace('<!--ICON_MAIL-->',ICON_MAIL).replace('<!--ICON_IN-->',ICON_IN).replace('<!--ICON_GH-->',ICON_GH)
h=h.replace('<!--INTERESTS-->',ints).replace('<!--PHOTOS-->',photos)
for i in range(4): h=h.replace('<!--SVG%d-->'%i,svgs[i])
glb=base64.b64encode(open(A+'/rafale.glb','rb').read()).decode()
scripts=('<script>\n'+app+'\n</script>\n<script>\n'+text+'\n</script>\n'
         '<script>\n/* three.js r128 GLTFLoader */\n'+loader+'\n</script>\n'
         '<script>window.RAFALE_B64="'+glb+'";</script>\n'
         '<script>\n'+intro+'\n</script>')
h=h.replace('<!--SCRIPTS-->',scripts)
assert '<!--' not in re.sub(r'<!-- =+ .*? =+ -->|<!-- \d\d .*? -->','',h), [m for m in re.findall(r'<!--[A-Z_0-9]+-->',h)]
out=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else ROOT+'/index.html'
open(out,'w').write(h)
print('built',out,len(h)//1024,'KB')
