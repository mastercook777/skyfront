import * as T from 'three';

// Position is in the local frame of each fabrication (wing, shell, nacelle,
// articulated hand). Surface detail stays registered through every bank and roll.
export function alloy(kind:'wing'|'shell'|'hardware'){
 const m=new T.MeshStandardMaterial({metalness:.29,roughness:.42});
 m.customProgramCacheKey=()=>kind;
 m.onBeforeCompile=shader=>{
  const vary='varying vec3 vSheet;\nvarying vec3 vAxis;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vSheet=(instanceMatrix*vec4(position,1.)).xyz;
   vAxis=normalize(mat3(instanceMatrix)*normal);
  `);
  shader.fragmentShader=vary+`
   float grain(vec2 p){
    vec3 r=fract(p.xyx*vec3(.1031,.1030,.0973));
    r+=dot(r,r.yzx+33.33);
    return fract((r.x+r.y)*r.z);
   }
   float seam(float d,float w,float aa){
    return 1.-smoothstep(max(.0,w-aa),w+aa,d);
   }
   float lineWork(vec2 uv){
    vec2 d=abs(fract(uv+.5)-.5);
    float aa=max(.0001,max(fwidth(uv.x),fwidth(uv.y)));
    float ch=min(d.x,d.y);
    float panel=seam(ch,.006,aa);
    float row=seam(abs(ch-.026),.004,aa);
    float rivet=seam(length(vec2(ch-.033,fract((uv.x+uv.y)*12.)/12.-.041)),.009,aa);
    float lip=seam(abs(ch-.014),.004,aa);
    return (1.-smoothstep(.015,.105,aa))*(.303*panel+.067*row+.24*rivet-.133*lip);
   }
   `+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 n=abs(vAxis);
    vec2 sheet=n.z>max(n.y,n.x)?vSheet.xy:(n.y>n.x?vSheet.xz:vSheet.zy);
    ${kind==='wing'?`
      float span=vSheet.z;
      float chord=(vSheet.x+.392-.352*span)/max(.57,2.58-.158*span);
      sheet=vec2(span*.6,chord*1.96);
      float split=abs(chord-.52);
      float edge=fwidth(chord);
      diffuseColor.rgb*=1.-.67*seam(split,.013,edge)-.48*seam(abs(chord+.78),.009,edge);
      if(chord<-.79)diffuseColor.rgb*=vec3(.72,.76,.84);
      if(chord>.54)diffuseColor.rgb*=vec3(.82,.87,.94);
      float root=1.-smoothstep(1.,2.93,span);
      diffuseColor.rgb*=1.-.4*root;
    `:kind==='shell'?`
      sheet=vec2(vSheet.z*.51,atan(vSheet.x,vSheet.y)*1.29);
      diffuseColor.rgb*=1.-.17*(1.-smoothstep(.6,1.28,abs(vSheet.y)))*(1.-smoothstep(1.4,3.4,abs(vSheet.z)));
    `:`sheet*=.79;`}
    float plateNoise=grain(floor(sheet));
    float brush=grain(floor(sheet*vec2(19.,199.)));
    float ink=lineWork(sheet);
    diffuseColor.rgb*=1.-ink+(plateNoise-.5)*.083+(brush-.5)*.036;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.061,.101),.12);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 ray=normalize(vViewPosition);
    float edgeLight=pow(1.-max(.0,dot(ray,normal)),3.);
    vec3 sky=reflect(-ray,normal);
    float sunset=pow(max(.0,dot(sky,normalize(vec3(-.74,.34,.46)))),23.);
    float cloud=smoothstep(-.1,.06,sky.y)-smoothstep(.06,.19,sky.y);
    outgoingLight*=mix(vec3(.70,.78,.97),vec3(1.1,1.02,.93),smoothstep(-.13,.31,normal.y));
    outgoingLight+=vec3(1.,.65,.34)*sunset*.68+vec3(.54,.7,.95)*(.16*edgeLight+.08*cloud)*(.12+.88*diffuseColor.g);
    outgoingLight*=1.-.36*smoothstep(.68,.98,edgeLight);
    #include <opaque_fragment>
   `);
 };
 return m;
}