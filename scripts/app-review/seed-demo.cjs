/**
 * Persistent, synthetic App Store review account. Never copies client data.
 * Secrets are generated locally and written to a git-ignored 0600 file.
 * Run using: node --env-file=.env scripts/app-review/seed-demo.cjs
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const db = new PrismaClient();
const EMAIL = 'apple-review-al-fallo@example.invalid';
const STATUS = 'app_review_demo';
const CREDENTIALS = path.resolve(__dirname, '../../.app-review-demo-credentials.json');

const ingredients = {
  desayuno: [
    ['Yogur griego natural', 200, 125, 8, 4, 9],
    ['Copos de avena', 65, 380, 13, 64, 7],
    ['Plátano', 120, 89, 1, 23, 0.3],
  ],
  comida: [
    ['Arroz blanco cocido', 200, 130, 2.7, 28, 0.3],
    ['Pollo a la plancha', 160, 165, 31, 0, 3.6],
    ['Verduras salteadas', 180, 55, 2, 8, 1.5],
    ['Aceite de oliva', 10, 900, 0, 0, 100],
  ],
  cena: [
    ['Patata asada', 220, 92, 2.5, 21, 0.1],
    ['Salmón al horno', 150, 210, 20, 0, 13],
    ['Ensalada variada', 140, 25, 1, 4, 0.2],
  ],
};
function meal(name, items) {
  return { name, items: { create: items.map((i,order)=>({
    nameSnapshot:i[0], quantityG:i[1], kcalPer100:i[2], proteinPer100:i[3],
    carbsPer100:i[4], fatPer100:i[5], selected:true, order,
  })) } };
}
function days() {
  const data = [
    { name:'Lunes · Entreno de fuerza', type:'entreno', meals:['desayuno','comida','cena'] },
    { name:'Martes · WOD intenso', type:'entreno', meals:['desayuno','comida','cena'] },
    { name:'Miércoles · Recuperación', type:'descanso', meals:['desayuno','comida','cena'] },
    { name:'Jueves · HYROX', type:'entreno', meals:['desayuno','comida','cena'] },
    { name:'Viernes · Entreno técnico', type:'entreno', meals:['desayuno','comida','cena'] },
    { name:'Sábado · Actividad libre', type:'mixto', meals:['desayuno','comida','cena'] },
    { name:'Domingo · Descanso', type:'descanso', meals:['desayuno','comida','cena'] },
  ];
  return data.map((x,order)=>({name:x.name,dayType:x.type,order,meals:{create:x.meals.map((name,i)=>({...meal(name,ingredients[name]),order:i}))}}));
}
(async()=>{
  let existing = await db.client.findUnique({where:{email:EMAIL}});
  if (existing && existing.status !== STATUS) throw new Error('Review email is not assigned to a demo account. Refusing to modify it.');
  let secret;
  if (fs.existsSync(CREDENTIALS)) {
    secret = JSON.parse(fs.readFileSync(CREDENTIALS, 'utf8'));
    if (secret.email !== EMAIL) throw new Error('Stored review credentials refer to a different email.');
  } else {
    secret = {email:EMAIL,password:'AfN-'+crypto.randomBytes(21).toString('base64url'),createdAt:new Date().toISOString()};
    fs.writeFileSync(CREDENTIALS,JSON.stringify(secret,null,2)+'\n',{mode:0o600,flag:'wx'});
  }
  fs.chmodSync(CREDENTIALS,0o600);
  const passwordHash = await bcrypt.hash(secret.password,12);
  const client = existing
    ? await db.client.update({where:{id:existing.id},data:{passwordHash,status:STATUS,anamnesisCompletedAt:existing.anamnesisCompletedAt||new Date(),contractSignedAt:existing.contractSignedAt||new Date(),initialCheckInDone:true}})
    : await db.client.create({data:{
        fullName:'Atleta Demo Al Fallo',email:EMAIL,passwordHash,status:STATUS,
        anamnesisCompletedAt:new Date(),contractSignedAt:new Date(),initialCheckInDone:true,
        programStartDate:new Date('2026-10-01T10:00:00Z'),programEndDate:new Date('2027-04-01T10:00:00Z'),
        programDurationMonths:6,subscriptionStatus:'active',
      }});
  await db.nutritionProfile.upsert({
    where:{clientId:client.id},
    create:{clientId:client.id,sex:'other',heightCm:170,weightKg:72,weeklyFrequency:5,level:'rx',goal:'rendimiento',allergies:[],intolerances:[],dislikes:[],supplements:[]},
    update:{heightCm:170,weightKg:72,weeklyFrequency:5,level:'rx',goal:'rendimiento'},
  });
  await db.macroTargets.upsert({
    where:{clientId:client.id},
    create:{clientId:client.id,kcalTraining:2550,proteinTraining:145,carbsTraining:315,fatTraining:75,kcalRest:2300,proteinRest:145,carbsRest:250,fatRest:75},
    update:{kcalTraining:2550,proteinTraining:145,carbsTraining:315,fatTraining:75},
  });
  const existingPlan = await db.nutritionPlan.findFirst({where:{clientId:client.id,name:'Plan de rendimiento · Semana tipo'}});
  if (!existingPlan) await db.nutritionPlan.create({data:{
    clientId:client.id,name:'Plan de rendimiento · Semana tipo',description:'Una semana flexible para combinar CrossFit, HYROX y descanso.',
    goal:'rendimiento',notes:'Ejemplo de prueba para Apple. Las cantidades son orientativas y completamente ficticias.',
    supplementation:'Ejemplo educativo: hidratarse durante el entrenamiento según duración e intensidad.',
    days:{create:days()},
  }});
  if (await db.checkIn.count({where:{clientId:client.id}}) === 0) {
    for (let i=0;i<6;i++) await db.checkIn.create({data:{
      clientId:client.id,date:new Date(Date.UTC(2026,9,23+i*7,12)),weightKg:[73.3,73.0,72.8,72.6,72.4,72.2][i],
      waistCm:81-i*.3,adherencePct:[80,83,87,85,90,92][i],energy:[3,3,4,4,4,5][i],
      notes:'Registro ficticio de demostración. Semana '+(i+1),status:'revisado',
      reviewedAt:new Date(Date.UTC(2026,9,24+i*7,10)),reviewNotes:'Buen trabajo con la regularidad. Mantén una distribución de comidas que te resulte sostenible.',
      clientSeenReviewAt:new Date(Date.UTC(2026,9,25+i*7,10)),
    }});
  }
  const existingPosts = await db.communityFeedPost.count({where:{authorClientId:client.id}});
  if (existingPosts===0) {
    const p = await db.communityFeedPost.create({data:{
      authorClientId:client.id,title:'¡Bienvenido a Al Fallo!',
      body:'Esta publicación forma parte de una cuenta ficticia preparada exclusivamente para la revisión de Apple. Aquí puedes compartir experiencias y dudas con tu comunidad de atletas.',
      category:'general',published:true,pinned:true,
    }});
    await db.communityComment.create({data:{postId:p.id,clientId:client.id,body:'Ejemplo: hoy he organizado mi comida alrededor del entrenamiento y me ha resultado muy cómodo.'}});
    await db.communityFeedPost.create({data:{
      authorClientId:client.id,title:'Organiza tu semana de entrenamiento',
      body:'Demo: combina sesiones de CrossFit y HYROX con comida suficiente, descanso e hidratación. El objetivo es que el plan se adapte a tu vida.',
      category:'general',published:true,
    }});
  }
  console.log(JSON.stringify({ok:true,clientId:client.id,email:EMAIL,credentialFile:CREDENTIALS,plans:await db.nutritionPlan.count({where:{clientId:client.id}}),checkIns:await db.checkIn.count({where:{clientId:client.id}}),communityPosts:await db.communityFeedPost.count({where:{authorClientId:client.id}}),containsRealClientData:false}));
})().catch(err=>{console.error('DEMO_SEED_ERROR',err.message);process.exitCode=1}).finally(()=>db.$disconnect());
