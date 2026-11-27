importScripts('../landmarks.js','../data.js','../rules.js','../levels.js','../difficulty.js','../generator.js');
self.onmessage=({data})=>{
 try{
  const card=CardGenerator.generate(data.seed,()=>self.postMessage({status:'Etsitään sopivaa raporttia…'}),{level:data.level,profile:'mobile'});
  self.postMessage({card});
 }catch{self.postMessage({error:'Sopivaa raporttia ei löytynyt.'});}
};
