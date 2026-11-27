import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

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

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
