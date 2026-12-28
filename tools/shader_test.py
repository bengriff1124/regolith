# Strict check of every drawing program, as phone drivers do it: a uniform used in both stages must have the same type and
# precision in both. Desktop drivers let this pass. python3 tools/shader_test.py
import http.server,threading,functools,os,re
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT+'/dist'));threading.Thread(target=srv.serve_forever,daemon=True).start()
HOOK='''window.regoStop=true;window.PR=[];{const P=WebGL2RenderingContext.prototype,ss=P.shaderSource,at=P.attachShader,lk=P.linkProgram;P.shaderSource=function(s,t){s.__t=t;return ss.call(this,s,t)};P.attachShader=function(p,s){(p.__s??=[]).push([this.getShaderParameter(s,this.SHADER_TYPE)===this.VERTEX_SHADER?0:1,s.__t]);return at.call(this,p,s)};P.linkProgram=function(p){const r=lk.call(this,p);PR.push(p.__s.slice().sort((a,b)=>a[0]-b[0]).map(x=>x[1]));return r}}'''
def pre(src):
    # enough of a preprocessor for #if / #ifdef / #define NAME [value]
    src=re.sub(r'/\*.*?\*/',' ',src,flags=re.S);src=re.sub(r'//[^\n]*','',src);D={'GL_ES':'1','__VERSION__':'300'};st=[];out=[]
    def ev(e):
        e=re.sub(r'defined\s*\(?\s*(\w+)\s*\)?',lambda m:'1' if m[1] in D else '0',e)
        for _ in range(5):e=re.sub(r'\b[A-Za-z_]\w*\b',lambda m:D.get(m[0]) or '0',e)
        try:return bool(eval(e.replace('&&',' and ').replace('||',' or ').replace('!=','~=').replace('!',' not ').replace('~=','!=')))
        except Exception:return True
    for l in src.split('\n'):
        m=re.match(r'\s*#\s*(\w+)\s*(.*)',l)
        if not m:
            if all(s[0] for s in st):out.append(l)
            continue
        k,a=m[1],m[2].strip();on=all(s[0] for s in st)
        if k=='ifdef':v=a.split()[0] in D;st.append([v,v])
        elif k=='ifndef':v=a.split()[0] not in D;st.append([v,v])
        elif k=='if':v=ev(a) if on else False;st.append([v,v])
        elif k=='elif':v=not st[-1][1] and ev(a);st[-1]=[v,st[-1][1] or v]
        elif k=='else':st[-1]=[not st[-1][1],True]
        elif k=='endif':st.pop()
        elif on and k=='define':
            q=re.match(r'(\w+)(\(.*?\))?\s*(.*)',a)
            if q and not q[2]:D[q[1]]=q[3] or '1'
        elif on and k=='undef':D.pop(a,None)
    return '\n'.join(out)
def uniforms(src,stage):
    s=pre(src);P={'int':'mediump','sampler2D':'lowp','samplerCube':'lowp'} if stage else {'float':'highp','int':'highp','sampler2D':'lowp','samplerCube':'lowp'};U={}
    for m in re.finditer(r'precision\s+(\w+)\s+(\w+)\s*;|uniform\s+(?:(lowp|mediump|highp)\s+)?(\w+)\s+([^;{]+);',s):
        if m[1]:P[m[2]]=m[1];continue
        t=m[4];b='float' if re.match(r'float|vec|mat',t) else 'int' if re.match(r'u?int|[iu]vec',t) else t
        if t=='bool' or t.startswith('bvec'):b=None
        for n in m[5].split(','):U[re.match(r'\s*(\w+)',n)[1]]=(t,m[3] or P.get(b,'none' if b else ''))
    return U
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':200,'height':200});g.set_default_timeout(180000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    g.route('**/three.min.js',lambda r:r.fulfill(path=ROOT+'/tools/three.min.js',content_type='application/javascript'));g.route('**fonts.g*/**',lambda r:r.abort())
    g.add_init_script(HOOK);g.goto(f'http://127.0.0.1:{srv.server_port}/index.html');g.wait_for_function('window.rego&&!document.getElementById("load").classList.contains("on")')
    GO="""([t,ids])=>{const d=rego,run=n=>{for(let i=0;i<n;i++)d.step(1/30);d.render()};d.Q.set(t);d.goTitle();run(2);d.goHangar();run(2);
      for(const id of ids){const w=d.W(id);d.MapS.w=d.ALL.indexOf(w);d.MapS.site=0;d.goMap();d.launch();d.inp.go=1;run(60);d.inp.go=0;
        if(w.gal){d.G.w=w;d.Galaxy.make(w);d.startSurvey();run(20)}else{d.world(w,0,7);d.startLand();run(20);d.startDrive();d.inp.go=1;run(60);for(const k of d.Events.CAN[id]||[]){d.Events.clear();d.Events.begin(k,d.G.target);run(6)}d.inp.go=0;d.startClimb&&(d.startClimb(w),run(10))}
        d.startEntry&&(d.startEntry(),run(30))}}"""
    for t in(2,1,0):g.evaluate(GO,[t,['moon','mars','titan','europa','venus','prox','trap','lhs','and','lmc','m51','m87']])
    pr=g.evaluate('PR');bad={}
    for v,f in pr:
        a,c=uniforms(v,0),uniforms(f,1)
        for n in a.keys()&c.keys():
            if a[n]!=c[n]:
                q=re.search(r'#define SHADER_NAME (.*)',v);bad.setdefault((n,a[n],c[n]),set()).add(q[1] if q else '?')
    print(len(pr),'programs checked')
    if not bad:print('all programs are safe for phones')
    for k,v in bad.items():print('BAD',k[0],'vertex',k[1],'fragment',k[2],'in',sorted(v)[:6])
    print('ALL GOOD' if not bad else f'{len(bad)} PROBLEMS');b.close();raise SystemExit(bool(bad))
