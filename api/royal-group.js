import { put, get } from '@vercel/blob';

const MAX_MEMBERS = 10;

function sanitizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
}

function sanitizeId(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 40);
}

function sanitizeDate(raw) {
  const s = String(raw || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function generateGroupCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'RYL-';
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function todayKeyUtc() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function pushFeed(group, text) {
  group.feed = Array.isArray(group.feed) ? group.feed : [];
  group.feed.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    text: String(text || '').slice(0, 140)
  });
  if (group.feed.length > 20) group.feed.length = 20;
}

function sanitizeMemberPayload(raw, existing = null) {
  const now = Date.now();
  const prev = existing || {};
  const hero = raw?.hero && typeof raw.hero === 'object' ? raw.hero : (prev.hero || {});
  return {
    id: sanitizeId(raw?.id || prev.id),
    name: String(raw?.name || prev.name || 'Herói').trim().slice(0, 18) || 'Herói',
    level: Math.max(1, Math.min(999, Number(raw?.level ?? prev.level ?? 1) || 1)),
    rank: String(raw?.rank || prev.rank || 'RANK E').slice(0, 12),
    progressPct: Math.max(0, Math.min(100, Math.round(Number(raw?.progressPct ?? prev.progressPct ?? 0) || 0))),
    destinyPoints: Math.max(0, Math.min(999, Math.round(Number(raw?.destinyPoints ?? prev.destinyPoints ?? 0) || 0))),
    weekHitGoal: Boolean(raw?.weekHitGoal ?? prev.weekHitGoal ?? false),
    trainedToday: Boolean(raw?.trainedToday ?? prev.trainedToday ?? false),
    waterPct: Math.max(0, Math.min(100, Math.round(Number(raw?.waterPct ?? prev.waterPct ?? 0) || 0))),
    moodId: String(raw?.moodId || prev.moodId || 'normal').slice(0, 20),
    moodIcon: String(raw?.moodIcon || prev.moodIcon || 'moodNormal').slice(0, 20),
    moodLabel: String(raw?.moodLabel || prev.moodLabel || 'Pronto').slice(0, 24),
    deadlineDate: sanitizeDate(raw?.deadlineDate) || prev.deadlineDate || null,
    atk: Math.max(10, Math.min(9999, Math.round(Number(raw?.atk ?? prev.atk ?? 20) || 20))),
    def: Math.max(2, Math.min(9999, Math.round(Number(raw?.def ?? prev.def ?? 8) || 8))),
    maxHp: Math.max(80, Math.min(99999, Math.round(Number(raw?.maxHp ?? prev.maxHp ?? 140) || 140))),
    potions: Math.max(0, Math.min(99, Math.round(Number(raw?.potions ?? prev.potions ?? 1) || 0))),
    hero: {
      tierIndex: Math.max(0, Math.min(11, Number(hero.tierIndex ?? 0) || 0)),
      gender: hero.gender === 'fem' ? 'fem' : 'masc',
      skin: String(hero.skin || 'clara').slice(0, 16),
      hair: String(hero.hair || 'castanho').slice(0, 16),
      outfit: String(hero.outfit || 'azul').slice(0, 16),
      armorColors: hero.armorColors || null,
      weaponColors: hero.weaponColors || null,
      hasAura: Boolean(hero.hasAura)
    },
    joinedAt: prev.joinedAt || now,
    lastSeen: now
  };
}

function recalcGroup(group) {
  const members = Array.isArray(group.members) ? group.members : [];
  // Maior data escolhida por qualquer integrante (sem teto máximo)
  let maxDeadline = sanitizeDate(group.deadlineDate);
  for (const m of members) {
    const d = sanitizeDate(m.deadlineDate);
    if (d && (!maxDeadline || d > maxDeadline)) maxDeadline = d;
  }
  group.deadlineDate = maxDeadline || todayKeyUtc();

  // Barreira coletiva = média do progresso de todos os integrantes
  if (members.length === 0) {
    group.avgProgressPct = 0;
    group.barrierPct = 100;
  } else {
    let sumProgress = 0;
    let sumReduction = 0;
    for (const m of members) {
      const pct = Math.max(0, Math.min(100, Number(m.progressPct) || 0));
      const pts = Math.max(0, Number(m.destinyPoints) || 0);
      sumProgress += pct;
      sumReduction += Math.min(100, Math.round(pct * 0.85 + Math.min(15, pts * 3)));
    }
    group.avgProgressPct = Math.round(sumProgress / members.length);
    group.barrierPct = Math.max(0, 100 - Math.round(sumReduction / members.length));
  }

  // Vida do Dragão balanceada com a quantidade de pessoas (1..10) + barreira
  const count = Math.max(1, Math.min(MAX_MEMBERS, members.length));
  const barrierMult = 1 + (group.barrierPct / 100) * 2.5;
  const maxHp = Math.round(1200 * count * barrierMult);
  group.boss = group.boss || { maxHp, hp: maxHp, defeated: false };
  group.boss.maxHp = maxHp;
  if (group.boss.defeated) {
    group.boss.hp = 0;
  } else if (!group.raid || group.raid.status !== 'fighting') {
    group.boss.hp = maxHp;
  }

  const endMs = new Date(`${group.deadlineDate}T23:59:59Z`).getTime();
  const daysLeft = Math.max(0, Math.ceil((endMs - Date.now()) / 86400000));
  group.daysLeft = daysLeft;
  group.canChallengeBoss = daysLeft === 0 || group.avgProgressPct >= 85;
  group.updatedAt = Date.now();
  return group;
}

async function readGroup(code) {
  try {
    const result = await get(`groups/${code}.json`, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200) return null;
    const text = await new Response(result.stream).text();
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function writeGroup(group) {
  await put(`groups/${group.code}.json`, JSON.stringify(group), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json'
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const code = sanitizeCode(req.query?.code);
    if (code.length < 4) return res.status(400).json({ error: 'Código de grupo inválido.' });
    const group = await readGroup(code);
    if (!group) return res.status(404).json({ error: 'Grupo não encontrado.' });
    recalcGroup(group);
    return res.status(200).json({ ok: true, group });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const action = String(body.action || '');

    if (action === 'create') {
      const groupName = String(body.groupName || 'Guilda Royal').trim().slice(0, 28) || 'Guilda Royal';
      const member = sanitizeMemberPayload(body.member);
      if (member.id.length < 3) return res.status(400).json({ error: 'Identificador do jogador inválido.' });
      const code = generateGroupCode();
      const group = {
        code,
        name: groupName,
        season: 1,
        leaderId: member.id,
        createdAt: Date.now(),
        deadlineDate: member.deadlineDate || todayKeyUtc(),
        members: [member],
        encourages: {},
        feed: [],
        boss: { maxHp: 1200, hp: 1200, defeated: false },
        raid: { status: 'idle', round: 0, readyIds: [], participants: {}, log: [] }
      };
      pushFeed(group, `${member.name} fundou o grupo "${groupName}"!`);
      recalcGroup(group);
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    const code = sanitizeCode(body.code);
    if (code.length < 4) return res.status(400).json({ error: 'Código do grupo inválido.' });
    const group = await readGroup(code);
    if (!group) return res.status(404).json({ error: 'Grupo não encontrado. Confira o código!' });

    const actorId = sanitizeId(body.memberId || body.member?.id);
    if (actorId.length < 3) return res.status(400).json({ error: 'Jogador inválido.' });

    if (action === 'join') {
      const idx = group.members.findIndex((m) => m.id === actorId);
      if (idx === -1 && group.members.length >= MAX_MEMBERS) {
        return res.status(400).json({ error: `Grupo cheio! Limite máximo de ${MAX_MEMBERS} integrantes.` });
      }
      const prevDeadline = group.deadlineDate;
      const incoming = sanitizeMemberPayload(body.member, idx >= 0 ? group.members[idx] : null);
      if (idx >= 0) {
        group.members[idx] = incoming;
      } else {
        group.members.push(incoming);
        pushFeed(group, `${incoming.name} entrou no grupo (${group.members.length}/${MAX_MEMBERS})!`);
      }
      recalcGroup(group);
      if (prevDeadline && group.deadlineDate > prevDeadline) {
        pushFeed(group, `Prazo do grupo estendido para ${group.deadlineDate} (maior data).`);
      }
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    const memberIdx = group.members.findIndex((m) => m.id === actorId);
    if (memberIdx === -1) {
      return res.status(403).json({ error: 'Você não faz mais parte deste grupo.', kicked: true });
    }

    if (action === 'sync') {
      const prevDeadline = group.deadlineDate;
      const prevPct = group.members[memberIdx].progressPct || 0;
      group.members[memberIdx] = sanitizeMemberPayload(body.member, group.members[memberIdx]);
      const newPct = group.members[memberIdx].progressPct || 0;
      if (newPct > prevPct) {
        pushFeed(group, `${group.members[memberIdx].name} avançou para ${newPct}% da meta!`);
      }
      recalcGroup(group);
      if (prevDeadline && group.deadlineDate > prevDeadline) {
        pushFeed(group, `Prazo do grupo atualizado para ${group.deadlineDate}.`);
      }
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    if (action === 'encourage') {
      const targetId = sanitizeId(body.targetId);
      const target = group.members.find((m) => m.id === targetId);
      if (!target || targetId === actorId) return res.status(400).json({ error: 'Integrante inválido.' });
      const today = todayKeyUtc();
      const key = `${actorId}:${targetId}`;
      group.encourages = group.encourages || {};
      if (group.encourages[key] === today) {
        return res.status(400).json({ error: `Você já incentivou ${target.name} hoje!` });
      }
      group.encourages[key] = today;
      pushFeed(group, `${group.members[memberIdx].name} incentivou ${target.name} a bater a meta!`);
      recalcGroup(group);
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    if (action === 'kick') {
      if (group.leaderId !== actorId) return res.status(403).json({ error: 'Apenas o Líder pode remover integrantes.' });
      const targetId = sanitizeId(body.targetId);
      if (targetId === actorId) return res.status(400).json({ error: 'Use Sair do Grupo para sair.' });
      const tIdx = group.members.findIndex((m) => m.id === targetId);
      if (tIdx === -1) return res.status(404).json({ error: 'Integrante não encontrado.' });
      const removed = group.members.splice(tIdx, 1)[0];
      if (group.raid?.readyIds) group.raid.readyIds = group.raid.readyIds.filter((x) => x !== targetId);
      if (group.raid?.participants) delete group.raid.participants[targetId];
      pushFeed(group, `${removed.name} foi removido do grupo pelo Líder.`);
      recalcGroup(group);
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    if (action === 'leave') {
      const leaving = group.members.splice(memberIdx, 1)[0];
      if (group.raid?.readyIds) group.raid.readyIds = group.raid.readyIds.filter((x) => x !== actorId);
      if (group.raid?.participants) delete group.raid.participants[actorId];
      pushFeed(group, `${leaving.name} saiu do grupo.`);
      if (group.leaderId === actorId && group.members.length > 0) {
        group.leaderId = group.members[0].id;
        pushFeed(group, `${group.members[0].name} assumiu a liderança do grupo.`);
      }
      recalcGroup(group);
      await writeGroup(group);
      return res.status(200).json({ ok: true, left: true, group });
    }

    if (action === 'new_season') {
      if (group.leaderId !== actorId) return res.status(403).json({ error: 'Apenas o Líder pode iniciar nova temporada.' });
      const newDeadline = sanitizeDate(body.deadlineDate);
      group.season = (group.season || 1) + 1;
      if (newDeadline) group.deadlineDate = newDeadline;
      for (const m of group.members) {
        m.progressPct = 0;
        m.destinyPoints = 0;
        m.weekHitGoal = false;
        if (newDeadline) m.deadlineDate = newDeadline;
      }
      group.boss = { maxHp: 1200, hp: 1200, defeated: false };
      group.raid = { status: 'idle', round: 0, readyIds: [], participants: {}, log: [] };
      pushFeed(group, `Temporada ${group.season} iniciada! Novo Dragão do Sedentarismo despertou!`);
      recalcGroup(group);
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    // ===== RAID EM TURNOS CO-OP EM TEMPO REAL =====
    group.raid = group.raid || { status: 'idle', round: 0, readyIds: [], participants: {}, log: [] };

    if (action === 'raid_open') {
      recalcGroup(group);
      if (group.boss?.defeated) return res.status(400).json({ error: 'O Dragão desta temporada já foi derrotado!' });
      if (!group.canChallengeBoss) {
        return res.status(400).json({ error: `Raid libera no dia final ou em 85% da meta do grupo (${group.avgProgressPct}%).` });
      }
      if (group.raid.status !== 'fighting') {
        group.raid = {
          status: 'lobby',
          round: 0,
          openedBy: actorId,
          readyIds: [actorId],
          participants: {},
          log: [`${group.members[memberIdx].name} abriu a Sala da Raid! Marquem ESTOU PRONTO.`]
        };
        pushFeed(group, `${group.members[memberIdx].name} chamou o grupo para a Raid contra o Dragão!`);
      }
      group.members[memberIdx].lastSeen = Date.now();
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    if (action === 'raid_ready') {
      if (group.raid.status !== 'lobby') return res.status(400).json({ error: 'A sala de espera não está aberta.' });
      const set = new Set(group.raid.readyIds || []);
      if (set.has(actorId)) set.delete(actorId);
      else set.add(actorId);
      group.raid.readyIds = Array.from(set);
      group.members[memberIdx].lastSeen = Date.now();
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    if (action === 'raid_start') {
      if (group.leaderId !== actorId) return res.status(403).json({ error: 'Apenas o Líder pode iniciar a Raid.' });
      if (group.raid.status !== 'lobby') return res.status(400).json({ error: 'Abra a sala de espera primeiro.' });
      const readyMembers = group.members.filter((m) => (group.raid.readyIds || []).includes(m.id));
      const minNeeded = group.members.length >= 2 ? 2 : 1;
      if (readyMembers.length < minNeeded) {
        return res.status(400).json({ error: `Aguardando pelo menos ${minNeeded} integrantes prontos na sala!` });
      }
      recalcGroup(group);
      const barrierMult = 1 + (group.barrierPct / 100) * 2.5;
      const raidBossMaxHp = Math.round(1200 * readyMembers.length * barrierMult);
      const participants = {};
      for (const m of readyMembers) {
        participants[m.id] = {
          id: m.id,
          name: m.name,
          hp: m.maxHp,
          maxHp: m.maxHp,
          atk: m.atk,
          def: m.def,
          potions: m.potions,
          specialCharge: 0,
          actedThisRound: false,
          alive: true,
          totalDamage: 0
        };
      }
      group.boss.maxHp = raidBossMaxHp;
      group.boss.hp = raidBossMaxHp;
      group.raid = {
        status: 'fighting',
        round: 1,
        bossMaxHp: raidBossMaxHp,
        bossHp: raidBossMaxHp,
        readyIds: readyMembers.map((m) => m.id),
        participants,
        log: [`RODADA 1: ${readyMembers.length} heróis entraram na arena contra o Dragão do Sedentarismo (${raidBossMaxHp} HP)!`]
      };
      pushFeed(group, `A Raid em Grupo começou com ${readyMembers.length} heróis!`);
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    if (action === 'raid_action') {
      if (group.raid.status !== 'fighting') return res.status(400).json({ error: 'Nenhuma Raid em andamento.' });
      const p = group.raid.participants?.[actorId];
      if (!p) return res.status(403).json({ error: 'Você não está nesta Raid.' });
      if (!p.alive) return res.status(400).json({ error: 'Seu Herói caiu nesta luta! Torça pelos aliados.' });
      if (p.actedThisRound) return res.status(400).json({ error: 'Você já agiu nesta rodada! Aguarde os aliados.' });

      const move = String(body.move || 'attack');
      const barrierFactor = Math.max(0.2, 1 - (group.barrierPct / 100) * 0.8);
      const log = Array.isArray(group.raid.log) ? group.raid.log : [];

      if (move === 'potion') {
        if (p.potions <= 0) return res.status(400).json({ error: 'Sem poções disponíveis!' });
        p.potions -= 1;
        const heal = Math.round(p.maxHp * 0.45);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        p.actedThisRound = true;
        log.unshift(`${p.name} usou Poção e recuperou +${heal} HP!`);
      } else {
        const isSpecial = move === 'special';
        if (isSpecial && p.specialCharge < 3) {
          return res.status(400).json({ error: 'Especial ainda não está carregado (3/3)!' });
        }
        const mult = isSpecial ? 2.25 : 1.0;
        const roll = 0.9 + Math.random() * 0.2;
        const dmg = Math.max(12, Math.round(p.atk * 2.1 * mult * barrierFactor * roll));
        group.raid.bossHp = Math.max(0, group.raid.bossHp - dmg);
        group.boss.hp = group.raid.bossHp;
        p.totalDamage = (p.totalDamage || 0) + dmg;
        p.specialCharge = isSpecial ? 0 : Math.min(3, (p.specialCharge || 0) + 1);
        p.actedThisRound = true;
        log.unshift(`${p.name} usou ${isSpecial ? 'GOLPE ESPECIAL' : 'Ataque'} e causou ${dmg} de dano!`);
      }

      // Vitória imediata?
      if (group.raid.bossHp <= 0) {
        group.raid.status = 'victory';
        group.boss.defeated = true;
        group.boss.hp = 0;
        log.unshift('VITÓRIA CO-OP! O Dragão do Sedentarismo foi derrotado pelo grupo!');
        pushFeed(group, `VITÓRIA! O grupo derrotou o Dragão do Sedentarismo na Temporada ${group.season}!`);
      } else {
        // Verifica se TODOS os vivos já agiram na rodada
        const aliveList = Object.values(group.raid.participants).filter((x) => x.alive);
        const allActed = aliveList.length > 0 && aliveList.every((x) => x.actedThisRound);
        if (allActed) {
          // ATAQUE GERAL (AoE) DO DRAGÃO EM TODOS OS MEMBROS VIVOS!
          const bossBaseAtk = 34 + group.raid.round * 4 + Math.round((group.barrierPct / 100) * 32);
          const dmgSummary = [];
          for (const h of aliveList) {
            const taken = Math.max(8, Math.round((bossBaseAtk - h.def * 0.45) * (0.88 + Math.random() * 0.24)));
            h.hp = Math.max(0, h.hp - taken);
            h.actedThisRound = false;
            if (h.hp <= 0) {
              h.alive = false;
              dmgSummary.push(`${h.name} -${taken} (CAIU!)`);
            } else {
              dmgSummary.push(`${h.name} -${taken}`);
            }
          }
          log.unshift(`DRAGÃO REVIDOU (Ataque Geral): ${dmgSummary.join(' | ')}`);
          const stillAlive = Object.values(group.raid.participants).filter((x) => x.alive);
          if (stillAlive.length === 0) {
            group.raid.status = 'defeat';
            log.unshift('DERROTA! Todos os heróis caíram. Treinem, reduzam a barreira e tentem de novo!');
          } else {
            group.raid.round += 1;
            log.unshift(`--- RODADA ${group.raid.round}: vez de todos os heróis vivos! ---`);
          }
        }
      }

      if (log.length > 24) log.length = 24;
      group.raid.log = log;
      group.members[memberIdx].lastSeen = Date.now();
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    if (action === 'raid_close') {
      if (group.leaderId !== actorId && group.raid.status !== 'defeat') {
        return res.status(403).json({ error: 'Apenas o Líder pode encerrar a sala.' });
      }
      group.raid = { status: 'idle', round: 0, readyIds: [], participants: {}, log: [] };
      recalcGroup(group);
      await writeGroup(group);
      return res.status(200).json({ ok: true, group });
    }

    return res.status(400).json({ error: 'Ação desconhecida.' });
  } catch (err) {
    return res.status(500).json({ error: 'Erro no servidor do grupo.', detail: String(err?.message || '') });
  }
}
