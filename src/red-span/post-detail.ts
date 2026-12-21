import * as T from 'three';

// Keep the original skeletons live. Only the opaque, shared leaves of
// riflemen actually in cover are drawn together. Webbing and bars stay local.
export function postDetail(scene:T.Scene){
 const roster:(T.Group|undefined)[]=[];
 const batches:{mesh:T.InstancedMesh;parts:T.Mesh[]}[]=[];
 let dirty=false;
 function set(slot:number,root?:T.Group){
  if(roster[slot]===root)return;
  roster[slot]=root;dirty=true;
 }
 function regroup(){
  dirty=false;
  for(const {mesh,parts} of batches){
   for(const p of parts)p.visible=true;
   scene.remove(mesh);mesh.dispose();
  }
  batches.length=0;
  const groups=new Map<string,T.Mesh[]>();
  for(const root of roster)root?.traverseVisible(o=>{
   if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o.children.length||
    !o.geometry.userData.sharedArmy||Array.isArray(o.material)||o.material.transparent||
    !o.castShadow||!o.receiveShadow)return;
   const key=o.geometry.id+'/'+o.material.id;
   let parts=groups.get(key);
   if(!parts)groups.set(key,parts=[]);
   parts.push(o);
  });
  for(const parts of groups.values()){
   if(parts.length<2)continue;
   const {geometry,material}=parts[0],mesh=new T.InstancedMesh(geometry,material,parts.length);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.castShadow=mesh.receiveShadow=true;
   scene.add(mesh);
   for(const p of parts)p.visible=false;
   batches.push({mesh,parts});
  }
 }
 // The battlefield scene is the tactical coordinate frame. Read the
 // articulated world transforms after Three updates them for this frame.
 function sync(){
  if(dirty)regroup();
  for(const {mesh,parts} of batches){
   for(let i=0;i<parts.length;i++)mesh.setMatrixAt(i,parts[i].matrixWorld);
   mesh.instanceMatrix.needsUpdate=true;
   mesh.computeBoundingSphere();
  }
 }
 return {set,sync};
}
