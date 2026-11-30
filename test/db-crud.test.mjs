import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, readSubject, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 演示播种、建档、新增 VTE 记录与删档闭环', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.skipped, false)
    assert.equal(seeded.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 9)
    assert.ok(boot.METRIC_DEFS.length >= 22)
    assert.equal(boot.profiles[0].id, 'profile-a')
    assert.ok(boot.profiles[0].vteRecord.khoranaVerbatimText.includes('Khorana'))
    assert.ok(boot.profiles[0].vteRecord.spesiVerbatimText.includes('sPESI'))

    const created = createSubject(db, { name: '王明', ageYears: 58, tag: '胃癌 · 近端 DVT', thrombusSiteText: '左侧股浅静脉', vteSubtypeText: '近端下肢 DVT' })
    assert.equal(created.ok, true)

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'D_DIMER', value: 1.25, unit: 'mg/L FEU' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'lmwh_enoxaparin_dalteparin', title: '依诺肝素 60mg q12h', startDate: '2026-11-20' } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'bleeding_plt', profileKey: created.profileKey, payload: { pltVal: 42, hbVal: 105, bleedingGrade: 1, antiXaVal: 0.35 } })
    assert.equal(r3.ok, true)
    const r4 = saveHospital(db, { profileKey: created.profileKey, name: '肿瘤防治中心', dept: '血管外科 VTE 门诊' })
    assert.equal(r4.ok, true)

    const r5 = addRecord(db, {
      kind: 'emergency_hospitals',
      profileKey: created.profileKey,
      payload: {
        hospitals: [
          { id: 'eh-1', group: 'pe_er_icu', rank: 1, name: '示范急诊溶栓中心', dept: '急诊科/呼吸重症', doctor: '张主任', phone: '010-12345678', distanceKm: 3.2, capabilityVerified: true, note: '24h CTPA 与溶栓绿色通道' },
        ],
      },
    })
    assert.equal(r5.ok, true)

    const r6 = addRecord(db, {
      kind: 'unified_score',
      profileKey: created.profileKey,
      payload: {
        inputs: { date: '2026-11-30', tumorRisk: '2', plt: 185, hb: 108, wbc: 8.2, bmi: 23.4, ageYears: 58, heartRate: 112, sbpMmhg: 118, spo2Pct: 94, crUmol: 92, weightKg: 60, sex: 'male', cardioPulmFlag: '1', asymmetricSwellingFlag: '1', bedriddenSurgeryFlag: '0', hemoptysisFlag: '0', prevVteFlag: '1' },
        labsToSave: [
          { metricKey: 'PLT', value: 185, date: '2026-11-30' },
          { metricKey: 'HB', value: 108, date: '2026-11-30' },
          { metricKey: 'NON_EXISTENT_KEY', value: 99, date: '2026-11-30' },
        ],
      },
    })
    assert.equal(r6.ok, true)
    assert.equal(r6.savedLabs, 2)

    const sub = readSubject(db, created.profileKey)
    assert.equal(sub.emergencyHospitals.length, 1)
    assert.equal(sub.emergencyHospitals[0].name, '示范急诊溶栓中心')
    assert.equal(sub.scoreInputs.plt, 185)
    assert.ok(sub.labs.some((l) => l.metricKey === 'PLT' && l.value === 185))

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
