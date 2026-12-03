/** Read/write QA on synthetic accounts only. Leaves the persistent demo intact. */
const assert=require('node:assert/strict');
const {PrismaClient}=require('@prisma/client');
const crypto=require('node:crypto');
const fs=require('node:fs');
const db=new PrismaClient();
const origin=process.env.QA_BASE_URL||'http://localhost:3449';
const demoEmail='apple-review-al-fallo@example.invalid';
const realTestEmail=`apple-isolation-test-${crypto.randomBytes(5).toString('hex')}@example.invalid`;
let regular=null, regularPost=null, sessionDemo=null, sessionReal=null;
const tests=[];
async function request(path,token,init={}){
 const res=await fetch(origin+path,{...init,headers:{...(init.headers||{}),...(token?{Cookie:`afn_client_session=${token}`}:{})},redirect:'manual'});
 const type=res.headers.get('content-type')||'';
 const content=type.includes('application/json')?await res.json():await res.text();
 return {status:res.status,content,headers:res.headers};
}
(async()=>{
 const cred=JSON.parse(fs.readFileSync('.app-review-demo-credentials.json','utf8'));
 assert.equal(cred.email,demoEmail);
 const demo=await db.client.findUniqueOrThrow({where:{email:demoEmail},select:{id:true,status:true}});
 assert.equal(demo.status,'app_review_demo');
 const login=await fetch(origin+'/cliente/auth',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email:cred.email,password:cred.password}),redirect:'manual'});
 assert.equal(login.status,303);assert(login.headers.get('location')?.endsWith('/cliente'));
 const cookie=login.headers.get('set-cookie')?.match(/afn_client_session=([^;]+)/)?.[1];assert(cookie);
 tests.push('demo credentials authenticate');
 regular=await db.client.create({data:{email:realTestEmail,fullName:'QA aislamiento sin datos reales',status:'activo',anamnesisCompletedAt:new Date(),contractSignedAt:new Date()}});
 sessionReal=await db.clientSession.create({data:{clientId:regular.id,token:crypto.randomBytes(30).toString('base64url'),expiresAt:new Date(Date.now()+60*60*1000)}});
 regularPost=await db.communityFeedPost.create({data:{authorClientId:regular.id,body:'Publicación sintética privada del grupo real, no visible para demo.',published:true}});
 const demoPosts=await db.communityFeedPost.findMany({where:{authorClientId:demo.id},select:{id:true}});
 assert(demoPosts.length>=2);
 const [feedDemo,feedRegular]=await Promise.all([
  request('/api/community/feed',cookie),request('/api/community/feed',sessionReal.token),
 ]);
 assert.equal(feedDemo.status,200);assert.equal(feedRegular.status,200);
 assert(!feedDemo.content.some(p=>p.id===regularPost.id));
 assert(feedDemo.content.some(p=>p.id===demoPosts[0].id));
 assert(!feedRegular.content.some(p=>demoPosts.some(d=>d.id===p.id)));
 assert(feedRegular.content.some(p=>p.id===regularPost.id));
 tests.push('feeds are isolated both directions');
 for(const [role,token,otherPost] of [['demo',cookie,regularPost.id],['regular',sessionReal.token,demoPosts[0].id]]){
  const comments=await request(`/api/community/feed/${otherPost}/comments`,token);
  assert.equal(comments.status,200);assert.deepEqual(comments.content,[]);
  const commentSubmit=await request(`/api/community/feed/${otherPost}/comments`,token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body:'No debería publicarse'})});
  assert.equal(commentSubmit.status,404);
  const like=await request(`/api/community/feed/${otherPost}/react`,token,{method:'POST'});
  assert.equal(like.status,404);
  tests.push(`${role} cannot read, comment or react to opposite partition`);
 }
 const disallowedReport=await request('/api/cliente/community/reports',cookie,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targetType:'post',postId:regularPost.id,reason:'spam'})});
 assert.equal(disallowedReport.status,404);tests.push('demo cannot report real athlete posts');
 for(const path of ['/cliente','/cliente/plan','/cliente/progreso','/cliente/checkin','/cliente/comunidad','/cliente/recetas','/cliente/recursos']){
  const r=await request(path,cookie);
  assert.equal(r.status,200,`${path}: ${r.status}`);
  assert(!r.content.includes('QA aislamiento sin datos reales'),path);
  tests.push(`${path} renders safely`);
 }
 const realName=regular.fullName;
 const html=await request('/cliente/comunidad',cookie);
 assert(!html.content.includes(realName));tests.push('SSR community contains no real-actor names');
 console.log('APP_REVIEW_ISOLATION_OK',JSON.stringify({checks:tests.length,tests,demoPosts:demoPosts.length,regularDataExposed:false}));
})().catch(err=>{console.error('APP_REVIEW_QA_FAILED',err.stack?.slice(0,2000));process.exitCode=1}).finally(async()=>{
 if(regularPost)await db.communityFeedPost.deleteMany({where:{id:regularPost.id}}).catch(()=>{});
 if(sessionReal)await db.clientSession.deleteMany({where:{id:sessionReal.id}}).catch(()=>{});
 if(regular)await db.client.deleteMany({where:{id:regular.id}}).catch(()=>{});
 await db.$disconnect();
});
