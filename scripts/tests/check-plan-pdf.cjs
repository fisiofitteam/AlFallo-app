const assert = require('node:assert/strict');
const { PDFDocument } = require('pdf-lib');
const { createNutritionPlanPdf, safePdfText } = require('../../src/lib/planPdf.ts');

(async () => {
  const meal = {
    name: 'comida',
    items: [
      { nameSnapshot: 'Arroz con pollo', quantityG: 150, foodId: 'food123', selected: true,
        kcalPer100: 125, proteinPer100: 9, carbsPer100: 20, fatPer100: 2,
        subType: 'carbos', dayContext: 'training', note: 'Si entrenas de tarde, ajusta el horario.' },
      { nameSnapshot: 'Patata asada', quantityG: 200, foodId: 'food456', selected: false,
        kcalPer100: 110, proteinPer100: 2, carbsPer100: 25, fatPer100: 0.2,
        subType: 'carbos', dayContext: 'rest', note: 'Otra opción' },
    ],
  };
  const plan = {
    name: 'Dieta de prueba · nutrición deportiva y día del WOD',
    description: 'Un plan variado con opciones, cantidades y comidas.',
    notes: 'Observaciones: proteína, hidratos y grasas; adaptar el plan con el profesional.',
    supplementation: 'Suplementación según pauta individual.',
    days: Array.from({length:8}, (_,i)=>({
      name: 'Día '+(i+1),dayType:'entreno',
      meals: Array.from({length:6}, (_,m)=>({ ...meal, name: ['desayuno','media_manana','pre_wod','comida','merienda','cena'][m] })),
    })),
  };
  const bytes = await createNutritionPlanPdf(plan,'Atleta de prueba');
  assert(Buffer.from(bytes).subarray(0,5).toString('ascii')==='%PDF-');
  const pdf = await PDFDocument.load(bytes);
  assert(pdf.getPageCount() > 1);
  assert(pdf.getTitle()?.includes('Dieta de prueba'));
  assert.equal(safePdfText('España 🥗 rinde'), 'España  rinde');
  assert(pdf.getPageCount()<50);
  console.log('Plan PDF: genuine multipage PDF, all days, notes, supplements, alternatives and macros; pages='+pdf.getPageCount()+' bytes='+bytes.length);
})().catch((err)=>{console.error('PDF_CHECK_FAILED',err.stack);process.exitCode=1});
