/** One immutable particle buffer, one draw call, spectral separation per sprite. */
const vertexSource = `
precision highp float;
attribute vec4 aParticle;
uniform float uTime, uHoverIntensity, uGlitchIntensity, uInteractionSeed;
uniform float uEnergyIntensity, uDpr, uRadius, uBudget;
uniform vec2 uPointer;
uniform float uPointerInfluence;
varying float vDepth, vLight, vSpectral, vPhase, vBudget;
void main() {
  float t = uTime * .22;
  float formation = uInteractionSeed * .18;
  vec3 p = aParticle.xyz;
  float phase = fract(aParticle.w * 3819.7) * 6.2831853;
  vBudget = clamp((uBudget-aParticle.w*6000.)/200.,0.,1.);
  // Continuous low-frequency vector field, shared by all particles.
  vec3 flow = vec3(sin(p.y*3.+t+formation),sin(p.z*3.-t*.8),cos(p.x*3.+t*.7-formation));
  p += flow * (.045 + .025*uEnergyIntensity);
  float angle = t*.35;
  p.xz = mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xz;
  p.yz = mat2(.955,-.296,.296,.955)*p.yz;
  float band = exp(-pow((p.y-.32*sin(uInteractionSeed+t))/.20,2.));
  p += uGlitchIntensity * band * .075 * vec3(sin(p.z*7.+uInteractionSeed),cos(p.x*5.+t),sin(p.y*6.-t));
  vec2 delta = p.xy-uPointer;
  float field = exp(-dot(delta,delta)/.13)*uPointerInfluence;
  // Tangential fluid response: no rigid translation or radial hole.
  p.xy += field*.085*vec2(-delta.y,delta.x) + field*.018*flow.xy;
  p.z += field*.04*sin(phase+t*2.);
  float perspective = 2.8/(2.8-p.z*.35);
  gl_Position = vec4(p.x*perspective/1.35,-p.y*perspective/1.35,0.,1.);
  float depth = (p.z+1.)*.5;
  gl_PointSize = (1.65 + depth*1.1 + field*.7) * uDpr * clamp(uRadius/85.,.7,1.2);
  vDepth = depth;
  vLight = (.40+.60*depth) * (1.+uHoverIntensity*.22+field*.8);
  vSpectral = .045 + .20*uHoverIntensity + .26*uGlitchIntensity + field*.18;
  vPhase = phase + t + depth*3.;
}`;
const fragmentSource = `
precision mediump float;
uniform vec3 uDomainColor;
varying float vDepth, vLight, vSpectral, vPhase, vBudget;
void main() {
  vec2 uv = gl_PointCoord-.5;
  float white = exp(-dot(uv,uv)*32.);
  float alpha = exp(-dot(uv,uv)*15.);
  if(alpha<.03) discard;
  vec2 shift = vSpectral*vec2(.8, .22*sin(vPhase));
  vec3 spectral = vec3(exp(-dot(uv-shift,uv-shift)*24.), exp(-dot(uv,uv)*24.), exp(-dot(uv+shift,uv+shift)*24.));
  vec3 interference = .5+.5*cos(vPhase+vec3(0.,2.094,4.188));
  float glint = pow(.5+.5*sin(vPhase*1.7),10.);
  vec3 color = mix(uDomainColor, spectral*interference*1.9, (.04+vSpectral*1.1)*glint) + vec3(white*.35*vDepth);
  gl_FragColor = vec4(color,alpha*vLight*.90*vBudget);
}`;

export interface ParticleFrame {
  time: number; hover: number; glitch: number; seed: number;
  pointerX: number; pointerY: number; influence: number;
  intensity: number; color: Float64Array;
}
export class ParticleCore {
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private count = 6000;
  private budget = 6000;
  private lastTime = 0;
  private dpr = 1;
  private radius = 85;
  private lost = false;
  private loss = (event: Event) => { event.preventDefault(); this.lost = true; };
  private restore = () => { this.lost = false; this.initialize(); };
  constructor(private canvas: HTMLCanvasElement) {
    this.initialize();
    canvas.addEventListener('webglcontextlost', this.loss);
    canvas.addEventListener('webglcontextrestored', this.restore);
  }
  get available() { return Boolean(this.gl && this.program && !this.lost); }
  get particles() { return Math.ceil(this.budget); }
  private initialize() {
    this.program = null;
    this.buffer = null;
    const gl = this.canvas.getContext('webgl', {alpha:true, antialias:false, depth:false, powerPreference:'low-power'});
    if (!gl) return;
    this.gl = gl;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, vertexSource), fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) { if(vertex) gl.deleteShader(vertex); if(fragment) gl.deleteShader(fragment); return; }
    const program = gl.createProgram()!;
    gl.attachShader(program,vertex); gl.attachShader(program,fragment); gl.linkProgram(program);
    gl.deleteShader(vertex); gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) { gl.deleteProgram(program); return; }
    this.program = program;
    // Deterministic volume distribution; stable attributes throughout every interaction.
    const data = new Float32Array(6000*4);
    let seed = 1979;
    const random = () => { seed = Math.imul(seed,1664525)+1013904223|0; return (seed>>>0)/4294967296; };
    for(let i=0;i<6000;i++) {
      const z=random()*2-1, a=random()*Math.PI*2;
      const r=(i%3 ? .62+.30*Math.cbrt(random()) : .9*Math.cbrt(random()));
      const ring=Math.sqrt(1-z*z)*r;
      data.set([Math.cos(a)*ring,Math.sin(a)*ring,z*r,(i+.5)/6000],i*4);
    }
    this.buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW); gl.useProgram(program);
    const location=gl.getAttribLocation(program,'aParticle');
    gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location,4,gl.FLOAT,false,0,0);
    for(const name of ['uTime','uHoverIntensity','uGlitchIntensity','uInteractionSeed','uEnergyIntensity','uDpr','uRadius','uBudget','uPointer','uPointerInfluence','uDomainColor'])
      this.uniforms[name]=gl.getUniformLocation(program,name);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE); gl.disable(gl.DEPTH_TEST);
  }
  resize(radius: number, dpr: number, mobile: boolean) {
    this.radius=radius; this.dpr=dpr; this.count=mobile?2400:6000;
    const size=Math.ceil(radius*2.7*dpr);
    if(this.canvas.width!==size) this.canvas.width=this.canvas.height=size;
    this.canvas.style.width=this.canvas.style.height=`${radius*2.7}px`;
    this.gl?.viewport(0,0,size,size);
  }
  adapt(slow: boolean) { if(slow) this.count=Math.max(1200,Math.floor(this.count*.85)); }
  render(frame: ParticleFrame, x: number, y: number) {
    this.canvas.style.transform=`translate3d(${x-this.radius*1.35}px,${y-this.radius*1.35}px,0)`;
    if(!this.available) return;
    const gl=this.gl!, u=this.uniforms;
    const dt = Math.min(.05,Math.max(0,frame.time-this.lastTime));
    this.lastTime=frame.time;
    this.budget += (this.count-this.budget)*(1-Math.exp(-dt*9));
    gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(this.program);
    gl.uniform1f(u.uBudget,this.budget);
    gl.uniform1f(u.uTime,frame.time); gl.uniform1f(u.uHoverIntensity,frame.hover);
    gl.uniform1f(u.uGlitchIntensity,frame.glitch); gl.uniform1f(u.uInteractionSeed,frame.seed);
    gl.uniform1f(u.uEnergyIntensity,frame.intensity); gl.uniform1f(u.uDpr,this.dpr); gl.uniform1f(u.uRadius,this.radius);
    gl.uniform2f(u.uPointer,frame.pointerX,frame.pointerY); gl.uniform1f(u.uPointerInfluence,frame.influence);
    gl.uniform3f(u.uDomainColor,frame.color[0]/255,frame.color[1]/255,frame.color[2]/255);
    gl.drawArrays(gl.POINTS,0,Math.ceil(this.budget));
  }
  destroy() {
    this.canvas.removeEventListener('webglcontextlost',this.loss);
    this.canvas.removeEventListener('webglcontextrestored',this.restore);
    if(this.gl) { this.gl.deleteBuffer(this.buffer); this.gl.deleteProgram(this.program); }
    this.program=null; this.buffer=null; this.gl=null;
  }
}
