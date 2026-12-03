import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { put, head, del, BlobNotFoundError } from "@vercel/blob";
import { createClientErasure, normalizeFileUrl, type BlobErasure } from "../../src/lib/client-erasure";
const db = new PrismaClient({log:[{emit:"event",level:"query"}]});
const queries: string[]=[];
db.$on("query", event => { queries.push(event.query); });
let checks = 0;
const ok = (value: unknown, label: string) => { assert.ok(value, label); checks++; };
const base = "https://synthetic.public.blob.vercel-storage.com/";
const objects = new Set<string>();
const removed: string[] = [];
const inspected: string[] = [];
const failing = new Set<string>();
const blobs: BlobErasure = {
  async exists(url) { inspected.push(url); return objects.has(url); },
  async remove(url) {
    if (failing.has(url)) throw new Error("Synthetic provider outage");
    removed.push(url); objects.delete(url);
  },
};
const service = createClientErasure(db, blobs);
const name = "Atleta sintético de supresión";
async function request(clientId: string) {
  return db.clientDeletionRequest.findUniqueOrThrow({where:{clientId},include:{files:true}});
}
async function run() {
  assert.match(process.env.TEST_SCHEMA_NAME || "", /^af_erasure_test_[a-f0-9]{32}$/);
  assert.equal(new URL(process.env.DATABASE_URL!).searchParams.get("schema"),process.env.TEST_SCHEMA_NAME);
  assert.equal(await db.client.count(),0,"Refuse a non-empty test schema");
  assert.ok(queries.some(query=>query.includes('"'+process.env.TEST_SCHEMA_NAME+'"."Client"')),"Prisma must target the isolated schema");
  ok(normalizeFileUrl("https://a.public.blob.vercel-storage.com/photo.png?download=1#x") === "https://a.public.blob.vercel-storage.com/photo.png", "Blob URL normalized");
  ok(normalizeFileUrl("http://127.0.0.1/photo") === null, "Reject insecure URL");
  ok(normalizeFileUrl("https://user:pass@example.org/x") === null, "Reject credentials in URL");
  const own = base+"own.png", fail = base+"retry.pdf", shared = base+"shared.png", abandoned = base+"abandoned.png";
  for (const url of [own,fail,shared,abandoned]) objects.add(url);
  failing.add(fail);
  const a = await db.client.create({data:{fullName:name,imageUrl:fail}});
  const b = await db.client.create({data:{fullName:"Cuenta ajena",anamnesisData:{attachment:shared}}});
  await db.clientSession.create({data:{clientId:a.id,token:randomUUID(),expiresAt:new Date(Date.now()+60_000)}});
  await db.checkIn.create({data:{clientId:a.id,notes:"Datos ficticios"}});
  await db.competitionPlan.create({data:{clientId:a.id,title:"Prueba",pdfUrl:own,startDate:new Date(),endDate:new Date()}});
  const post=await db.communityFeedPost.create({data:{authorClientId:a.id,body:"Ficticio",imageUrl:own,videoUrl:"https://example.invalid/external.mp4"}});
  await db.communityFeedPost.create({data:{authorClientId:a.id,body:"Ficticio compartido",imageUrl:shared}});
  await db.communityReport.create({data:{reporterClientId:b.id,targetType:"post",postId:post.id,reason:"Prueba",details:"Ficticio"}});
  await db.planGenerationFeedback.create({data:{clientId:a.id,verdict:"good",reason:"Prueba",planSnapshot:{},planContextSnapshot:{}}});
  await service.recordUpload(a.id,abandoned);
  await assert.rejects(service.eraseAccount(a.id,"Nombre incorrecto"));
  ok(await db.client.count({where:{id:a.id}}) === 1,"Wrong confirmation does not delete");
  await service.eraseAccount(a.id,name);
  ok(await db.client.count({where:{id:a.id}}) === 0,"Account deleted");
  ok(await db.clientSession.count({where:{clientId:a.id}}) === 0,"Sessions revoked");
  ok(await db.checkIn.count({where:{clientId:a.id}}) === 0,"Cascade removes check-ins");
  ok(await db.client.count({where:{id:b.id}}) === 1,"Other account untouched");
  ok(await db.communityReport.count() === 0,"Loose reports cleaned");
  ok(await db.planGenerationFeedback.count() === 0,"Loose personal AI snapshots cleaned");
  let req=await request(a.id);
  ok(req.files.length === 5,"Inventory deduplicates URLs and includes unused uploads");
  ok(req.files.some(f=>f.url===fail && f.status==="error"),"Provider failure is durable");
  ok(req.files.some(f=>f.url===shared && f.status==="shared"),"References in JSON preserve shared file");
  ok(!removed.includes(shared) && objects.has(shared),"Shared object not deleted");
  ok(!inspected.some(url=>url.includes("example.invalid")),"No requests to external URLs");
  ok(req.filesVerifiedAt===null && !(await service.confirmErasure(a.id,"synthetic")),"Incomplete erasure cannot be confirmed");
  failing.delete(fail);
  await Promise.all([service.cleanFiles(a.id),service.cleanFiles(a.id)]);
  ok(removed.filter(url=>url===fail).length===1,"Concurrent retries use one lease");
  ok(removed.filter(url=>url===own).length===1,"Duplicate references delete object once");
  ok(!objects.has(abandoned),"Unused upload erased");
  await assert.rejects(service.reviewExceptions(a.id,"short"));
  await db.clientDeletionRequest.update({where:{clientId:a.id},data:{filesLeaseUntil:new Date(Date.now()+60_000)}});
  await assert.rejects(service.reviewExceptions(a.id,"No debe cerrar archivos durante una limpieza activa."));checks++;
  await db.clientDeletionRequest.update({where:{clientId:a.id},data:{filesLeaseUntil:null}});
  ok(!(await service.confirmErasure(a.id,"synthetic")),"External/shared exceptions prevent closure");
  await db.client.update({where:{id:b.id},data:{anamnesisData:{}}});
  await service.cleanFiles(a.id);
  ok(!objects.has(shared),"Shared file becomes deletable when references are removed");
  await service.reviewExceptions(a.id,"Archivo de ejemplo externo eliminado en su servicio de origen.");
  req=await request(a.id);
  ok(req.filesVerifiedAt!==null,"Verified only after exceptions resolved");
  ok(await service.confirmErasure(a.id,"synthetic"),"Completed request accepted when all files resolved");

  const late=base+"late.png";objects.add(late);failing.add(late);
  await service.recordUpload(a.id,late);
  req=await request(a.id);
  ok(req.status==="processing" && req.filesVerifiedAt===null && req.processedAt===null,"Late upload reopens completed request");
  ok(!(await service.confirmErasure(a.id,"synthetic")),"Late upload blocks closure");
  failing.delete(late);
  await service.cleanFiles(a.id);
  ok(!objects.has(late) && await service.confirmErasure(a.id,"synthetic"),"Late upload cleanup can complete");

  const legacy=await db.clientDeletionRequest.create({data:{clientId:"clegacyaccount000000",status:"processing"}});
  ok(!(await service.confirmErasure(legacy.clientId,"synthetic")),"Legacy deletion without inventory cannot be certified");
  const empty=await db.client.create({data:{fullName:name}});
  await service.eraseAccount(empty.id,name);
  ok(await service.confirmErasure(empty.id,"synthetic"),"No-file account can close with a captured empty inventory");
  await service.eraseAccount(empty.id,name);
  ok(await db.clientDeletionRequest.count({where:{clientId:empty.id}})===1,"Repeat erasure is idempotent");
  const many=await db.client.create({data:{fullName:name}});
  for(let i=0;i<8;i++){const url=base+"batch-"+i+".png";objects.add(url);await service.recordUpload(many.id,url);}
  await service.eraseAccount(many.id,name);
  ok(!(await service.confirmErasure(many.id,"synthetic")),"Pending batch cannot close");
  await service.cleanFiles(many.id);
  ok(await service.confirmErasure(many.id,"synthetic"),"Next batch resumes durable inventory");

  const bad=await db.client.create({data:{fullName:name,imageUrl:"https://synthetic.public.blob.vercel-storage.com.evil.example/a.png"}});
  await service.eraseAccount(bad.id,name);
  ok(!inspected.some(url=>url.includes("evil.example")),"Lookalike Blob domain is not fetched");

  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("Live Blob smoke test requires the project storage token");
  const prefix="privacy-qa/"+randomUUID()+"/";
  const created:string[]=[];
  try {
    const target=await put(prefix+"target.txt","Synthetic deletion check; no personal data.",{access:"public",addRandomSuffix:true});
    created.push(target.url);
    const control=await put(prefix+"control.txt","Synthetic control object; no personal data.",{access:"public",addRandomSuffix:true});
    created.push(control.url);
    const realClient=await db.client.create({data:{fullName:name,imageUrl:target.url}});
    const realService=createClientErasure(db);
    await realService.eraseAccount(realClient.id,name);
    await assert.rejects(head(target.url),BlobNotFoundError);checks++;
    ok((await head(control.url)).size>0,"Live storage preserves the unrelated control object");
    ok(await realService.confirmErasure(realClient.id,"synthetic"),"Live Blob erasure is verified end to end");
    console.log("LIVE_BLOB_ERASURE_OK: synthetic target removed; unrelated control preserved.");
  } finally {
    for(const url of created) {
      assert.ok(new URL(url).pathname.startsWith("/"+prefix));
      await del(url);
    }
  }
  console.log("CLIENT_ERASURE_TESTS_OK",{checks,isolatedDatabase:true,realClientDataUsed:false});
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>db.$disconnect());
