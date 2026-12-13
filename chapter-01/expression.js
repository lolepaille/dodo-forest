// Paint the expression in the mesh's rest coordinates. The skinned surface and
// its original cheek texture travel together through every head and jaw pose.
export function expression(material, profile = 'chick') {
  const tortoise = profile === 'toto', gecko = profile === 'gecko';
  const eye = { value: 1 }, gaze = { value: 0 }, voice = { value: 0 };
  material.onBeforeCompile = (program) => {
    Object.assign(program.uniforms, {eyeOpen: eye, gazeX: gaze, voice: voice});
    program.vertexShader = 'varying vec3 restPoint;\n' + program.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nrestPoint=position;');
    const location = gecko
      ? 'vec2 q=vec2((.805*(abs(p.x)-.184)-.59*(p.z-.632))/.099, (p.y-.862)/.064);'
      : tortoise
      ? 'vec2 q=vec2((abs(p.x)-.114)/.048, (p.y-.85)/.054);'
      : 'vec2 q=vec2((abs(p.x)-.139)/.073, (p.y-.595)/.082);';
    program.fragmentShader = `
      varying vec3 restPoint;
      uniform float eyeOpen, gazeX, voice;
      float disk(vec2 v, float r, float blur) {
        return 1.0-smoothstep(r-blur,r+blur,length(v));
      }
    ` + program.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec3 p = restPoint;
      ${location}
      q.y -= q.x*.045;
      float skin = ${gecko ? 'smoothstep(.36,.473,p.z)*(1.-smoothstep(.723,.755,p.z))' : tortoise ? 'smoothstep(.64,.694,p.z)*(1.-smoothstep(.781,.809,p.z))' : 'smoothstep(.09,.131,p.z)*(1.-smoothstep(.208,.242,p.z))'};
      float surround = skin*disk(q,1.09,.21);
      if (${gecko ? 'true':'false'}) {
        float clearEye = smoothstep(.043,.081,abs(p.x))*smoothstep(.739,.785,p.y)*(1.-smoothstep(.924,.976,p.y))*smoothstep(.33,.47,p.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.367,.678,.086),clearEye);
        surround*=smoothstep(.435,.494,p.z)*smoothstep(.785,.812,p.y);
      }
      if (${tortoise ? 'true' : 'false'}) surround *= smoothstep(.073,.092,abs(p.x));
      float glossEye = 0.;
      if(surround > 0.) {
        vec3 lid = mix(vec3(.94,.62,.32),vec3(1.,.86,.63),smoothstep(-1.,.45,q.y));
        if (${tortoise ? 'true' : 'false'}) lid = mix(vec3(.42,.37,.104),vec3(.82,.77,.34),smoothstep(-1.,.65,q.y));
        if (${gecko ? 'true' : 'false'}) lid = mix(vec3(.42,.69,.09),vec3(.28,.68,.073),smoothstep(-1.,.65,q.y));
        float centre = -.18*(1.-eyeOpen) + .1*q.x*q.x;
        float halfH = eyeOpen*sqrt(max(0.,1.-q.x*q.x))*.96;
        float aperture = abs(q.y-centre)-halfH;
        float inside = (1.-smoothstep(-.03,.02,aperture))*(1.-smoothstep(.93,1.,abs(q.x)));
        float edge = (1.-smoothstep(.025,.09,abs(aperture)))*(1.-smoothstep(.86,1.02,abs(q.x)));
        vec2 iris = vec2((q.x+.103-gazeX*sign(p.x))/.745,(q.y+.068)/.836);
        float rI = length(iris);
        vec3 amber = mix(vec3(.34,.134,.042),vec3(.047,.019,.009),smoothstep(-1.,.25,iris.y));
        amber=mix(amber,vec3(.035,.014,.007),smoothstep(.77,.99,rI));
        vec3 colour=mix(vec3(1.,.928,.768),amber,disk(iris,1.,.035));
        colour=mix(colour,vec3(.019,.009,.006),disk(iris-vec2(.02,.085),.656,.037));
        vec2 glint=iris*vec2(sign(p.x),1.);
        colour=mix(colour,vec3(1.75,1.63,1.44),disk(glint-vec2(-.335,.434),.199,.035));
        colour=mix(colour,vec3(1.1,.78,.43),disk(glint-vec2(.327,-.352),.075,.025));
        lid=mix(lid,vec3(.137,.043,.013),edge*(.21+.74*smoothstep(centre-.1,centre+.12,q.y)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(lid,colour,inside),surround);
        glossEye=inside*surround;
      }
      // The painted lip widens with the lower bill. Keep the hooked tip intact.
      if (${gecko ? 'true' : 'false'}) { } else if (!${tortoise ? 'true' : 'false'}) {
      float lip=.491-.107*(p.z-.19)+.8*max(0.,abs(p.x)-.075);
      float mouthBand=abs(p.y-lip);
      float visibleLip=smoothstep(.193,.223,p.z)*(1.-smoothstep(.254,.292,p.z))*
                       smoothstep(.045,.070,abs(p.x));
      float part=(1.-smoothstep(.002+.012*voice,.007+.012*voice,mouthBand))*visibleLip;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.021,.016),part);
      } else {
        float seam = .738 + 2.05*p.x*p.x;
        float shape = (1.-smoothstep(.112,.154,abs(p.x)))*smoothstep(.735,.79,p.z);
        float mouth = (1.-smoothstep(.004+voice*.009,.012+voice*.009,abs(p.y-seam)))*shape;
        diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.10,.022,.012),mouth);
      }
    `).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.33,glossEye);');
  };
  material.customProgramCacheKey = () => profile + '-eyes';
  return (open, direction, talk) => {eye.value=open;gaze.value=direction;voice.value=talk};
}
