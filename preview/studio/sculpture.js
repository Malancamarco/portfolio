// Parametric sculpture. Build each swept surface once, then light and move it on the GPU.
function sculpture(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, powerPreference:'low-power'});
  if (!gl) return null;
  const program = gl.createProgram();
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
    gl.deleteShader(s);
  }

  shader(gl.VERTEX_SHADER,`
    attribute vec3 position, normal;
    uniform vec3 angles;
    uniform float scale;
    varying vec3 vNorm, vPos;
    mat2 turn(float q){
      float c=cos(q),s=sin(q);
      return mat2(c,s,-s,c);
    }
    vec3 rotate(vec3 p){
      p.yz=turn(angles.x)*p.yz;
      p.xz=turn(angles.y)*p.xz;
      p.xy=turn(angles.z)*p.xy;
      return p;
    }
    void main(){
      vPos=rotate(position);
      vNorm=rotate(normal);
      gl_Position=vec4(vPos.xy*scale, -vPos.z*.2, 1.-vPos.z*.042);
    }`);

  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 vNorm, vPos;
    uniform float time;
    uniform vec3 tint;
    float band(float a,float b,float blur,float x) {
      return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));
    }
    void main(){
      vec3 n=normalize(vNorm);
      vec3 v=normalize(vec3(0.,0.,23.8)-vPos);
      float fres=1.-abs(dot(n,v));
      vec3 r=reflect(-v,n);
      float spin=.22*sin(time*.3);
      r.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*r.xz;
      vec3 ice=vec3(.76,.88,1.);
      vec3 silver=vec3(.93,.975,1.);
      float y=r.y+.14*r.x+.1*sin(4.*r.z+vPos.x*.45);
      float x=r.x+.16*r.z+.07*sin(vPos.y*1.6);
      float z=r.z+r.y*.32;
      vec3 c=vec3(.014,.028,.052)+ice*.052*(1.+r.y);
      c+=ice*(.5+.45*r.z)*smoothstep(.06,.68,y);
      c+=silver*band(.55,.82,.055,y)*(.77-.46*r.x);
      c+=ice*band(.86,.95,.016,y)*.44;
      c*=1.-.84*band(.19,.42,.072,y);
      c+=tint*band(.145,.195,.024,y)*(.55+.4*r.z);
      c+=tint*band(-.86,-.25,.25,y)*(.68-.48*r.z);
      c+=ice*band(-.92,-.80,.065,y)*.96;
      c+=tint*band(-.985,-.95,.018,y)*.8;
      c+=ice*band(-.17,-.135,.018,y)*(.38-.35*r.z);
      c+=silver*band(-.91,-.76,.04,x)*(.76+.56*r.z);
      c+=tint*band(.79,.98,.12,x)*.9;
      c+=silver*band(.72,.76,.018,x)*(.46-.42*r.y);
      c+=silver*band(.21,.32,.034,z)*(.43-.45*r.x);
      c+=tint*band(-.55,-.32,.15,z)*.56;
      c*=.36+.58*smoothstep(-1.5,1.55,vPos.z);
      c=pow(max(c,vec3(0.)),vec3(1.63));
      c+=vec3(.12,.115,.53)*band(-.36,-.14,.085,y)*max(0.,-r.x);
      c+=ice*.54*band(.05,.074,.01,y)*(.58+.52*r.x);
      c+=tint*.64*band(-.815,-.795,.01,z);
      c=mix(c,tint*1.3,pow(fres,3.)*.92);
      c+=silver*pow(fres,8.)*.68;
      gl_FragColor=vec4(c,1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const u = Object.fromEntries(['angles','time','tint','scale'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const {sin,cos,hypot,PI} = Math;
  const diff=(a,b)=>a.map((v,i)=>v-b[i]);
  const unit=a=>{ const len=hypot(...a); return a.map(v=>v/len); };
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  function path(t,id){
    if(id===0) return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.08*sin(3*t)];
    if(id===1) return [2.62*cos(t),1.48*sin(2*t),1.24*sin(t)];
    return [(2+.14*cos(3*t))*cos(t),(2+.14*cos(3*t))*sin(t),.87*sin(3*t)];
  }
  const rows=320, cols=128, count=rows*cols;
  const index=(i,j)=>((i+rows)%rows)*cols+(j+cols)%cols;
  const indices=new Uint16Array(count*6);
  for(let i=0,k=0;i<rows;i++) for(let j=0;j<cols;j++){
    const a=index(i,j),b=index(i+1,j),c=index(i+1,j+1),d=index(i,j+1);
    indices.set([a,b,c,a,c,d],k);
    k+=6;
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  for(const [name,offset] of [['position',0],['normal',12]]){
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
  }
  function geometry(id){
    const mesh=new Float32Array(count*6);
    for(let i=0;i<rows;i++){
      const t=2*PI*i/rows, p=path(t,id);
      const tangent=unit(diff(path(t+.001,id),path(t-.001,id)));
      const a=unit(cross(tangent,[0,0,1])), b=cross(tangent,a);
      const twist=[1.5*t+.42*cos(3*t),t,2*t][id];
      const width=[.87+.09*sin(t*3),.94,.87][id];
      const h=[.62,.48,.47][id];
      for(let j=0;j<cols;j++){
        const v=2*PI*j/cols;
        const radius=1+.075*cos(4*v+2*t)+.019*cos(8*v+2*t)+.009*cos(12*v+4*t);
        const x=width*radius*cos(v),y=h*radius*sin(v);
        const s=x*cos(twist)-y*sin(twist),r=x*sin(twist)+y*cos(twist);
        for(let l=0;l<3;l++) mesh[index(i,j)*6+l]=p[l]+a[l]*s+b[l]*r;
      }
    }
    const delta=(i,j,k,l)=>{
      const x=index(i,j)*6,y=index(k,l)*6;
      return [mesh[x]-mesh[y],mesh[x+1]-mesh[y+1],mesh[x+2]-mesh[y+2]];
    };
    for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){
      const n=unit(cross(delta(i+1,j,i-1,j),delta(i,j+1,i,j-1)));
      mesh.set(n,index(i,j)*6+3);
    }
    return mesh;
  }
  const cache=[];
  let current=-1;
  return (id, t, dx=0, dy=0, scale=1)=>{
    if (current!==id){
      cache[id] ||= geometry(id);
      gl.bufferData(gl.ARRAY_BUFFER,cache[id],gl.STATIC_DRAW);
      gl.uniform3fv(u.tint,[[.025,.69,1.],[.59,.41,1.],[1.,.38,.13]][id]);
      current=id;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u.time,t);
    gl.uniform3f(u.angles,.24+.19*sin(.48*t)+dy,-.28+.28*sin(.39*t)+dx,[.5,.4,.65][id]+.27*sin(.31*t));
    gl.uniform1f(u.scale,scale*[.244,.246,.269][id]);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}
