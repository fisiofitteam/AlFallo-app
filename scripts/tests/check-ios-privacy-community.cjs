/**
 * One-time integration test with two synthetic athletes, isolated by unique IDs.
 * It creates and then permanently removes ONLY the synthetic records it owns.
 * Run explicitly with AL_FALLO_QA_ALLOW_DB_WRITES=I_UNDERSTAND, never by CI.
 */
if (process.env.AL_FALLO_QA_ALLOW_DB_WRITES !== 'I_UNDERSTAND') {
  console.error('Requires explicit synthetic QA write opt-in.');process.exit(2);
}
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const root = process.env.QA_BASE_URL || 'http://localhost:3441';
const suffix = randomUUID().slice(0, 10);
const created = {clients:[],posts:[],comments:[],sessions:[]};
let tests=0;
async function http(path,token,method='GET',body){
  const res=await fetch(root+path,{method,headers:{...(token?{Cookie:`afn_client_session=${token}`}:{}) ,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,redirect:'manual'});
  const text=await res.text();let data;try{data=JSON.parse(text)}catch{data=text};return {status:res.status,data};
}
(async()=>{
 const before={clients:await db.client.count(),posts:await db.communityFeedPost.count(),comments:await db.communityComment.count(),reports:await db.communityReport.count(),blocks:await db.communityBlock.count(),requests:await db.clientDeletionRequest.count()};
 try{
  const [a,b]=await Promise.all([
   db.client.create({data:{fullName:'QA Apple Seguridad A',email:`qa-a-${suffix}@example.invalid`,anamnesisCompletedAt:new Date(),contractSignedAt:new Date()},select:{id:true}}),
   db.client.create({data:{fullName:'QA Apple Seguridad B',email:`qa-b-${suffix}@example.invalid`,anamnesisCompletedAt:new Date(),contractSignedAt:new Date()},select:{id:true}}),
  ]);
  created.clients.push(a.id,b.id);
  const tokens=[randomBytes(32).toString('base64url'),randomBytes(32).toString('base64url')];
  for(let i=0;i<2;i++){
   const rec=await db.clientSession.create({data:{clientId:created.clients[i],token:tokens[i],expiresAt:new Date(Date.now()+3600_000)},select:{id:true}});
   created.sessions.push(rec.id);
  }
  const noSession=await http('/api/cliente/community/reports',null,'POST',{targetType:'post'});
  assert.equal(noSession.status,401);tests++;
  const account=await http('/cliente/cuenta',tokens[0]);
  assert.equal(account.status,200);assert(account.data.includes('Solicitar eliminación definitiva'));tests++;
  const invalidReport=await http('/api/cliente/community/reports',tokens[0],'POST',{targetType:'post',postId:'invalid',reason:'spam'});
  assert.equal(invalidReport.status,400);tests++;
  const post=await http('/api/community/feed',tokens[1],'POST',{body:'Publicación sintética para verificación de TestFlight'});
  assert.equal(post.status,200);created.posts.push(post.data.id);tests++;
  const comments=await http(`/api/community/feed/${post.data.id}/comments`,tokens[1],'POST',{body:'Comentario ficticio de prueba Apple'});
  assert.equal(comments.status,200);created.comments.push(comments.data.id);tests++;
  const report=await http('/api/cliente/community/reports',tokens[0],'POST',{targetType:'post',postId:post.data.id,reason:'spam',details:'Prueba sintética'});
  assert.equal(report.status,200);tests++;
  const commentReport=await http('/api/cliente/community/reports',tokens[0],'POST',{targetType:'comment',postId:post.data.id,commentId:comments.data.id,reason:'acoso'});
  assert.equal(commentReport.status,200);tests++;
  const duplicate=await http('/api/cliente/community/reports',tokens[0],'POST',{targetType:'post',postId:post.data.id,reason:'spam'});
  assert.equal(duplicate.status,200);assert.equal(duplicate.data.alreadyReported,true);tests++;
  const beforeBlock=await http('/api/community/feed',tokens[0]);
  assert.equal(beforeBlock.status,200);assert(beforeBlock.data.some(x=>x.id===post.data.id));tests++;
  const block=await http('/api/cliente/community/blocks',tokens[0],'POST',{clientId:b.id});
  assert.equal(block.status,200);tests++;
  const allBlocked=await http('/api/cliente/community/blocks',tokens[0]);
  assert.equal(allBlocked.status,200);assert(allBlocked.data.blockedIds.includes(b.id));tests++;
  const afterBlock=await http('/api/community/feed',tokens[0]);
  assert.equal(afterBlock.status,200);assert(!afterBlock.data.some(x=>x.id===post.data.id));tests++;
  const deniedReaction=await http(`/api/community/feed/${post.data.id}/react`,tokens[0],'POST');
  assert.equal(deniedReaction.status,403);tests++;
  const hiddenComments=await http(`/api/community/feed/${post.data.id}/comments`,tokens[0]);
  assert.equal(hiddenComments.status,200);assert.equal(hiddenComments.data.length,0);tests++;
  const unblock=await http('/api/cliente/community/blocks',tokens[0],'DELETE',{clientId:b.id});
  assert.equal(unblock.status,200);tests++;
  const afterUnblock=await http('/api/community/feed',tokens[0]);
  assert.equal(afterUnblock.status,200);assert(afterUnblock.data.some(x=>x.id===post.data.id));tests++;
  const badContent=await http('/api/community/feed',tokens[0],'POST',{body:'Te voy a matar'});
  assert.equal(badContent.status,400);tests++;
  // Las fotos de atletas pasan por revisión humana: solo las ve el autor hasta aprobar.
  const photo=await http('/api/community/feed',tokens[1],'POST',{body:'Foto sintética pendiente de moderación',imageUrl:'https://example.invalid/qa-photo-test.jpg'});
  assert.equal(photo.status,200);assert.equal(photo.data.published,false);created.posts.push(photo.data.id);tests++;
  const seenByAuthor=await http('/api/community/feed',tokens[1]);
  assert(seenByAuthor.data.some(x=>x.id===photo.data.id));tests++;
  const hiddenToOthers=await http('/api/community/feed',tokens[0]);
  assert(!hiddenToOthers.data.some(x=>x.id===photo.data.id));tests++;
  await db.communityFeedPost.update({where:{id:photo.data.id},data:{published:true}});
  const approved=await http('/api/community/feed',tokens[0]);
  assert(approved.data.some(x=>x.id===photo.data.id));tests++;
  const deleteReq=await db.clientDeletionRequest.create({data:{clientId:a.id},select:{id:true}});
  const accountPending=await http('/cliente/cuenta',tokens[0]);
  assert.equal(accountPending.status,200);assert(accountPending.data.includes('Solicitud registrada'));tests++;
  console.log('SYNTHETIC_END_TO_END_OK',{checks:tests,reportCount:await db.communityReport.count({where:{reporterClientId:a.id}}),pendingDeletionId:!!deleteReq.id,realDataUsed:false});
 }finally{
  // Delete in dependency order. Do not query or delete any user-owned records.
  await db.communityReport.deleteMany({where:{reporterClientId:{in:created.clients}}});
  await db.clientDeletionRequest.deleteMany({where:{clientId:{in:created.clients}}});
  await db.communityBlock.deleteMany({where:{OR:[{blockerClientId:{in:created.clients}},{blockedClientId:{in:created.clients}}]}});
  await db.communityComment.deleteMany({where:{id:{in:created.comments}}});
  await db.communityFeedPost.deleteMany({where:{id:{in:created.posts}}});
  await db.clientSession.deleteMany({where:{id:{in:created.sessions}}});
  await db.client.deleteMany({where:{id:{in:created.clients}}});
  const after={clients:await db.client.count(),posts:await db.communityFeedPost.count(),comments:await db.communityComment.count(),reports:await db.communityReport.count(),blocks:await db.communityBlock.count(),requests:await db.clientDeletionRequest.count()};
  console.log('SYNTHETIC_CLEANUP',{before,after,identical:JSON.stringify(before)===JSON.stringify(after)});
  assert.deepEqual(after,before);
 }
})().catch(err=>{console.error('QA_FAILED',err.stack?.slice(0,1700));process.exitCode=1}).finally(()=>db.$disconnect());
