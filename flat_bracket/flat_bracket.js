/**
 * Flat bracket visualization - East top-left, South bottom-left, West top-right, Midwest bottom-right.
 * Click teams to advance them. Reuses logos and team logic from radial bracket.
 */

var LOGO_PATH = '../logos/';

function eloWinProb(eloA, eloB) {
  if (!Number.isFinite(eloA) || !Number.isFinite(eloB)) return null;
  if (eloB === 0) return 1;
  if (eloA === 0) return 0;
  return 1 / (1 + Math.pow(10, (eloB - eloA) / 1200));
}

function indexToLetter(index) {
  var result = '';
  index++;
  while (index > 0) {
    index--;
    result = String.fromCharCode(65 + (index % 26)) + result;
    index = Math.floor(index / 26);
  }
  return result;
}

var SIZE_CONFIG = {
  64: { startRound: 1, leafGids: [1, 64] },
  32: { startRound: 2, leafGids: [65, 96] },
  16: { startRound: 3, leafGids: [97, 112] },
  8: { startRound: 4, leafGids: [113, 120] },
  4: { startRound: 5, leafGids: [121, 124] }
};

function getLeafRound(size) {
  var c = SIZE_CONFIG[size] || SIZE_CONFIG[64];
  return c.startRound;
}

var r_to_l = ['1', '16', '8', '9', '5', '12', '4', '13',
              '6', '11', '3', '14', '7', '10', '2', '15'];
var l_to_r = ['15', '2', '10', '7', '14', '3', '11', '6',
              '13', '4', '12', '5', '9', '8', '16', '1'];

function getSeedForGid(gid) {
  if (gid >= 1 && gid <= 16) return r_to_l[(gid - 1) % 16];
  if (gid >= 17 && gid <= 32) return r_to_l[(gid - 17) % 16];
  if (gid >= 33 && gid <= 48) return l_to_r[(gid - 33) % 16];
  if (gid >= 49 && gid <= 64) return l_to_r[(gid - 49) % 16];
  return '';
}

function regionFromGid(gid) {
  if ((gid >= 1 && gid <= 16) || (gid >= 65 && gid <= 72) ||
      (gid >= 97 && gid <= 100) ||
      (gid == 113 || gid == 114 || gid == 121)) return 'south';
  if ((gid >= 17 && gid <= 32) || (gid >= 73 && gid <= 80) ||
      (gid >= 101 && gid <= 104) ||
      (gid == 115 || gid == 116 || gid == 122)) return 'west';
  if ((gid >= 33 && gid <= 48) || (gid >= 81 && gid <= 88) ||
      (gid >= 105 && gid <= 108) ||
      (gid == 117 || gid == 118 || gid == 123)) return 'midwest';
  if ((gid >= 49 && gid <= 64) || (gid >= 89 && gid <= 96) ||
      (gid >= 109 && gid <= 112) ||
      (gid == 119 || gid == 120 || gid == 124)) return 'east';
  return null;
}

function flatToRslot(gid) {
  if (gid >= 49 && gid <= 64) return gid - 48;
  if (gid >= 33 && gid <= 48) return gid - 16;
  if (gid >= 1 && gid <= 16) return gid + 32;
  if (gid >= 17 && gid <= 32) return gid + 32;
  return gid;
}

function getGameDay(gid, round, size, node) {
  if (size !== 64) return null;
  if (round === 1) {
    /* Each R64 game has 2 gids (2 team slots). Both must return same day. Use gameIdx = floor((gid - base) / 2). */
    var reg = regionFromGid(gid);
    /* 2026 R64: order East(1-8), South(9-16), Midwest(17-24), West(25-32) */
    if (reg === 'east') {
      var gameIdx = Math.floor((gid - 49) / 2);
      var eastBracketGame = [8, 7, 6, 4, 3, 5, 2, 1];
      var bracketGame = eastBracketGame[gameIdx];
      var eastDayByBracket = { 1: 1, 2: 1, 3: 2, 4: 1, 5: 2, 6: 1, 7: 2, 8: 2 };
      return eastDayByBracket[bracketGame] === 1 ? 'day1' : 'day2';
    }
    if (reg === 'midwest') {
      var gameIdx = Math.floor((gid - 33) / 2);
      var mwBracketGame = [8, 7, 6, 4, 3, 5, 2, 1];
      var bracketGame = mwBracketGame[gameIdx];
      var mwDayByBracket = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2 };
      return mwDayByBracket[bracketGame] === 1 ? 'day1' : 'day2';
    }
    var rSlot = flatToRslot(gid);
    var gameIdx = Math.floor((rSlot - 1) / 2);
    var r64 = [1,1,2,1,1,2,2,2, 1,1,2,2,2,2,2,2, 2,2,1,1,1,1,1,1, 2,2,1,1,1,1,2,2];
    return r64[gameIdx] === 1 ? 'day1' : 'day2';
  }
  if (round === 2) {
    /* R32 game inherits day from its R64 children: if both R64 games are day 1, R32 is day 1 */
    if (node && node.children && node.children.length === 2) {
      var c0 = node.children[0], c1 = node.children[1];
      if (c0.round === 1 && c1.round === 1) {
        return getGameDay(c0.gid, 1, size);
      }
    }
    /* 2026 R32: order East(1-4), South(5-8), Midwest(9-12), West(13-16); code gids: South 65-72, West 73-80, MW 81-88, East 89-96 */
    var r32 = [4, 3, 3, 3, 4, 3, 3, 4, 3, 4, 4, 4, 3, 4, 3, 4];
    var gameIdx = gid - 65;
    return r32[Math.floor(gameIdx / 2)] === 3 ? 'day1' : 'day2';
  }
  if (round === 3) {
    /* 2026 S16: East/South 1,2 day2; South 3,4 and MW 5,6 day1; West day2 */
    var reg = regionFromGid(gid);
    if (!reg) return null;
    var dayByRegion = { south: 'day1', west: 'day1', midwest: 'day2', east: 'day2' };
    return dayByRegion[reg] || null;
  }
  return null;
}

function buildtree(teams, size) {
  size = size || 64;
  var config = SIZE_CONFIG[size] || SIZE_CONFIG[64];
  var startRound = config.startRound;
  var leafMin = config.leafGids[0];
  var leafMax = config.leafGids[1];

  var round = 7;
  var gid = 127;

  var root = {
    gid: gid--,
    region: 'south-west-east-midwest',
    round: round--,
    children: []
  };

  var roundgames = { 7: [root] };

  function region(gid) {
    if ((gid >= 1 && gid <= 16) || (gid >= 65 && gid <= 72) ||
        (gid >= 97 && gid <= 100) ||
        (gid == 113 || gid == 114 || gid == 121)) return 'south';
    if ((gid >= 17 && gid <= 32) || (gid >= 73 && gid <= 80) ||
        (gid >= 101 && gid <= 104) ||
        (gid == 115 || gid == 116 || gid == 122)) return 'west';
    if ((gid >= 33 && gid <= 48) || (gid >= 81 && gid <= 88) ||
        (gid >= 105 && gid <= 108) ||
        (gid == 117 || gid == 118 || gid == 123)) return 'midwest';
    if ((gid >= 49 && gid <= 64) || (gid >= 89 && gid <= 96) ||
        (gid >= 109 && gid <= 112) ||
        (gid == 119 || gid == 120 || gid == 124)) return 'east';
    if (gid == 125) return 'east-south';
    if (gid == 126) return 'west-midwest';
    if (gid == 127) return 'south-west-east-midwest';
    throw new Error('undefined region for gid ' + gid);
  }

  while (round >= startRound) {
    roundgames[round] = [];
    for (var i = 0; i < roundgames[round + 1].length; i++) {
      var left = { gid: gid, region: region(gid), round: round, children: [] };
      gid--;
      var right = { gid: gid, region: region(gid), round: round, children: [] };
      gid--;
      roundgames[round + 1][i].children.push(left);
      roundgames[round + 1][i].children.push(right);
      roundgames[round].push(left);
      roundgames[round].push(right);
    }
    round--;
  }

  /* 2026 Final Four: left semi = East vs South, right semi = West vs Midwest.
   * Default build gives 125=South-West, 126=East-Midwest. Swap children to fix. */
  if (roundgames[6] && roundgames[5]) {
    var n125 = roundgames[6].filter(function(n) { return n.gid === 125; })[0];
    var n126 = roundgames[6].filter(function(n) { return n.gid === 126; })[0];
    var n121 = roundgames[5].filter(function(n) { return n.gid === 121; })[0];
    var n122 = roundgames[5].filter(function(n) { return n.gid === 122; })[0];
    var n123 = roundgames[5].filter(function(n) { return n.gid === 123; })[0];
    var n124 = roundgames[5].filter(function(n) { return n.gid === 124; })[0];
    if (n121 && n122 && n123 && n124 && n125 && n126) {
      n125.children = [n124, n121];
      n126.children = [n122, n123];
      n125.region = 'east-south';
      n126.region = 'west-midwest';
    }
  }

  function normalizeTeam(t) {
    if (typeof t === 'string') return { name: t };
    if (t && t.name) return t;
    return { name: 'Unknown' };
  }

  var leafGames = roundgames[startRound] || [];

  function findgame(leafList, gid) {
    for (var i = 0; i < leafList.length; i++) {
      if (leafList[i].gid === gid) return leafList[i];
    }
    return null;
  }

  if (size === 64 && teams && teams.south) {
    var regions = ['south', 'west', 'midwest', 'east'];
    var gid = 1;
    for (var r = 0; r < regions.length; r++) {
      var reg = regions[r];
      var order = (reg === 'south' || reg === 'west') ? r_to_l : l_to_r;
      for (var s = 0; s < order.length; s++) {
        var seed = order[s];
        var game = findgame(leafGames, gid);
        if (game) {
          var raw = teams[reg] && teams[reg][seed];
          game.team = normalizeTeam(raw || indexToLetter(gid - 1));
        }
        gid++;
      }
    }
  } else {
    for (var i = 0; i < leafGames.length; i++) {
      var game = leafGames[i];
      var raw = teams && teams[game.gid];
      game.team = normalizeTeam(raw || indexToLetter(i));
    }
  }

  return root;
}

function setParents(node, parent) {
  node.parent = parent;
  (node.children || []).forEach(function(c) { setParents(c, node); });
}

function collectNodes(root) {
  var nodes = [];
  function visit(n) {
    if (!n) return;
    nodes.push(n);
    (n.children || []).forEach(visit);
  }
  visit(root);
  return nodes;
}

/* Left = East + South, Right = West + Midwest */
function isLeftSide(gid) {
  var r = (gid >= 1 && gid <= 16) || (gid >= 49 && gid <= 64) ||
          (gid >= 65 && gid <= 72) || (gid >= 89 && gid <= 96) ||
          (gid >= 97 && gid <= 100) || (gid >= 109 && gid <= 112) ||
          (gid >= 113 && gid <= 114) || (gid >= 119 && gid <= 120) ||
          gid === 121 || gid === 124 || gid === 125;
  return r;
}

function getTeamsInSubtree(node) {
  var teams = {};
  if (!node) return teams;
  var children = node.children || [];
  if (children.length === 0 && node.team) {
    teams[node.team.name] = true;
    return teams;
  }
  for (var i = 0; i < children.length; i++) {
    var sub = getTeamsInSubtree(children[i]);
    for (var t in sub) teams[t] = true;
  }
  return teams;
}

function getSibling(node) {
  if (!node || !node.parent) return null;
  var children = node.parent.children || [];
  return children[0] === node ? children[1] : children[0];
}

function clipConflictingSelections(advancingGame) {
  var parent = advancingGame.parent;
  if (!parent) return;
  var sibling = getSibling(advancingGame);
  var losingTeams = getTeamsInSubtree(sibling);

  var node = parent;
  while (node) {
    if (node.team && losingTeams[node.team.name]) {
      node.team = undefined;
    }
    node = node.parent;
  }
}

function advanceTeam(game, updateFn) {
  if (!game || !game.team || !game.parent) return;
  var parent = game.parent;
  var isResetting = parent.team && parent.team.name === game.team.name;
  if (isResetting) {
    var node = parent;
    while (node) {
      if (node.team && node.team.name === game.team.name) {
        node.team = undefined;
      }
      node = node.parent;
    }
  } else {
    clipConflictingSelections(game);
    parent.team = game.team;
    var node = parent.parent;
    while (node) {
      if (node.team && node.team.name === game.team.name) {
        node.team = undefined;
      }
      node = node.parent;
    }
  }
  if (updateFn) updateFn();
}

function loadTeams(data) {
  var teams = {};
  var regions = ['south', 'west', 'midwest', 'east'];
  for (var r = 0; r < regions.length; r++) {
    var reg = regions[r];
    teams[reg] = {};
    for (var s = 1; s <= 16; s++) {
      var key = String(s);
      var val = data[reg] && data[reg][key];
      teams[reg][key] = (typeof val === 'object' && val.name) ? val : (val || indexToLetter(r * 16 + s - 1));
    }
  }
  return teams;
}

function normalizeBracketTeamKey(name) {
  if (!name || typeof name !== 'string') return '';
  return name.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
}

var S16_NAME_ALIASES = {
  uconn: 'Connecticut',
  'u conn': 'Connecticut',
  'st johns': "St John's",
  "st john's": "St John's",
  'michigan st': 'Michigan St',
  'michigan state': 'Michigan St',
  'iowa st': 'Iowa St',
  'iowa state': 'Iowa St'
};

function buildBracketTeamLookup(bracketData) {
  var byNorm = {};
  var byCanon = {};
  if (!bracketData || typeof bracketData !== 'object') return { byNorm: byNorm, byCanon: byCanon };
  var regions = ['south', 'west', 'midwest', 'east'];
  for (var r = 0; r < regions.length; r++) {
    var reg = regions[r];
    var obj = bracketData[reg];
    if (!obj || typeof obj !== 'object') continue;
    for (var k in obj) {
      if (!obj.hasOwnProperty(k)) continue;
      var entry = obj[k];
      if (typeof entry === 'object' && entry && entry.name) {
        var nm = entry.name;
        var t = { name: nm, seed: k, elo: entry.elo != null && Number.isFinite(entry.elo) ? entry.elo : 1500 };
        byNorm[normalizeBracketTeamKey(nm)] = t;
        byCanon[nm] = t;
      }
    }
  }
  return { byNorm: byNorm, byCanon: byCanon };
}

function resolveTeamFromBracket(name, lookup) {
  var norm = normalizeBracketTeamKey(name);
  if (S16_NAME_ALIASES[norm]) {
    var aliasTarget = S16_NAME_ALIASES[norm];
    var aliasNorm = normalizeBracketTeamKey(aliasTarget);
    if (lookup.byNorm[aliasNorm]) return lookup.byNorm[aliasNorm];
    if (lookup.byCanon[aliasTarget]) return lookup.byCanon[aliasTarget];
  }
  if (lookup.byNorm[norm]) return lookup.byNorm[norm];
  for (var k in lookup.byCanon) {
    if (lookup.byCanon.hasOwnProperty(k) && normalizeBracketTeamKey(k) === norm) return lookup.byCanon[k];
  }
  return { name: name, elo: 1500 };
}

function assignSweet16Matchups(root, matchups, bracketData) {
  var lookup = buildBracketTeamLookup(bracketData);
  var parents = collectNodes(root).filter(function(n) {
    return n.round === 4 && n.children && n.children.length === 2;
  });
  if (parents.length !== 8 || !matchups) return;

  function applyPair(parent, pair) {
    var ch = parent.children.slice().sort(function(a, b) { return a.gid - b.gid; });
    var t0 = pair && pair[0] ? resolveTeamFromBracket(String(pair[0]), lookup) : { name: 'Unknown', elo: 1500 };
    var t1 = pair && pair[1] ? resolveTeamFromBracket(String(pair[1]), lookup) : { name: 'Unknown', elo: 1500 };
    ch[0].team = t0;
    ch[1].team = t1;
  }

  /* Region-keyed JSON aligns with the 64-team flat bracket: east top-left, south bottom-left, west top-right, midwest bottom-right. */
  if (typeof matchups === 'object' && !Array.isArray(matchups) && matchups.east) {
    var regionOrder = ['east', 'south', 'west', 'midwest'];
    for (var ri = 0; ri < regionOrder.length; ri++) {
      var reg = regionOrder[ri];
      var pairs = matchups[reg];
      if (!pairs || !pairs.length) continue;
      var regParents = parents.filter(function(p) {
        var c0 = p.children[0];
        var c1 = p.children[1];
        return c0 && c1 && c0.region === reg && c1.region === reg;
      });
      regParents.sort(function(a, b) {
        var ma = Math.min(a.children[0].gid, a.children[1].gid);
        var mb = Math.min(b.children[0].gid, b.children[1].gid);
        /* East & Midwest use slotToY(slotsPerRegion-1-i): smaller min gid = lower on screen; larger min gid = top pair. */
        if (reg === 'east' || reg === 'midwest') return mb - ma;
        return ma - mb;
      });
      for (var j = 0; j < regParents.length && j < pairs.length; j++) {
        applyPair(regParents[j], pairs[j]);
      }
    }
    return;
  }

  /* Legacy: flat array of 8 pairs in global min-child-gid order (south, west, midwest, east by gid). */
  if (Array.isArray(matchups) && matchups.length === 8) {
    parents.sort(function(a, b) {
      var ma = Math.min(a.children[0].gid, a.children[1].gid);
      var mb = Math.min(b.children[0].gid, b.children[1].gid);
      return ma - mb;
    });
    for (var i = 0; i < 8; i++) {
      applyPair(parents[i], matchups[i]);
    }
  }
}

/**
 * Serialize bracket state for export.
 * Returns { version, advances, grayed } where advances is { gid: teamName },
 * grayed is { teamName: round } (round where burn starts, grayed from that round forward).
 */
function serializeState(root, grayedTeams) {
  var advances = {};
  collectNodes(root).forEach(function(node) {
    if (node.children && node.children.length > 0 && node.team && node.team.name) {
      advances[node.gid] = node.team.name;
    }
  });
  var grayedObj = {};
  if (grayedTeams && grayedTeams.forEach) {
    grayedTeams.forEach(function(round, teamName) {
      grayedObj[teamName] = round;
    });
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    advances: advances,
    grayed: grayedObj
  };
}

/**
 * Build map of team name -> team object from leaf nodes.
 */
function buildTeamNameToTeam(allNodes, size) {
  var lr = getLeafRound(size || 64);
  var map = {};
  allNodes.forEach(function(n) {
    if (n.round === lr && n.team && n.team.name) {
      map[n.team.name] = n.team;
    }
  });
  return map;
}

/**
 * Validate imported state. Returns { valid: boolean, error?: string }.
 */
function validateState(state, allNodes) {
  if (!state || typeof state !== 'object') {
    return { valid: false, error: 'Invalid state: not an object' };
  }
  var advances = state.advances;
  var grayed = state.grayed;
  if (!advances || typeof advances !== 'object') {
    return { valid: false, error: 'Invalid state: missing or invalid advances' };
  }
  if (state.version !== 1 && state.version !== undefined) {
    return { valid: false, error: 'Unsupported state version' };
  }
  if (grayed != null && !Array.isArray(grayed) && (typeof grayed !== 'object')) {
    return { valid: false, error: 'Invalid state: grayed must be an array or object' };
  }
  var validGids = {};
  allNodes.forEach(function(n) { validGids[n.gid] = true; });
  for (var gid in advances) {
    var g = parseInt(gid, 10);
    if (isNaN(g) || !validGids[g]) {
      return { valid: false, error: 'Invalid state: unknown gid ' + gid };
    }
    if (typeof advances[gid] !== 'string') {
      return { valid: false, error: 'Invalid state: advances values must be team names' };
    }
  }
  return { valid: true };
}

/**
 * Apply imported state to bracket. Call currentUpdate() after.
 */
function applyState(root, grayedTeams, state, allNodes, size) {
  var valid = validateState(state, allNodes);
  if (!valid.valid) return valid;

  function clearWinners(node) {
    if (node.children && node.children.length > 0) node.team = undefined;
    (node.children || []).forEach(clearWinners);
  }
  clearWinners(root);

  grayedTeams.clear();
  if (state.grayed && typeof state.grayed === 'object') {
    if (Array.isArray(state.grayed)) {
      state.grayed.forEach(function(name) {
        if (typeof name === 'string') grayedTeams.set(name, 1);
      });
    } else {
      for (var teamName in state.grayed) {
        if (state.grayed.hasOwnProperty(teamName)) {
          var r = parseInt(state.grayed[teamName], 10);
          grayedTeams.set(teamName, isNaN(r) ? 1 : r);
        }
      }
    }
  }

  var teamNameToTeam = buildTeamNameToTeam(allNodes, size);
  var gidToNode = {};
  allNodes.forEach(function(n) { gidToNode[n.gid] = n; });

  var rounds = [2, 3, 4, 5, 6, 7];
  rounds.forEach(function(r) {
    allNodes.filter(function(n) { return n.round === r; }).forEach(function(node) {
      var teamName = state.advances[node.gid];
      if (teamName) {
        var team = teamNameToTeam[teamName] || { name: teamName };
        node.team = team;
      }
    });
  });

  return { valid: true };
}

function isDeepestAdvancedNode(node) {
  if (!node || !node.team) return false;
  if (!node.parent) return true;
  return !node.parent.team || node.parent.team.name !== node.team.name;
}

function buildTeamNameToElo(allNodes) {
  var map = {};
  allNodes.forEach(function(n) {
    if (n.team && n.team.name && n.team.elo != null && Number.isFinite(n.team.elo)) {
      map[n.team.name] = n.team.elo;
    }
  });
  return map;
}

var ROUND_LABELS = ['Round of 32', 'Sweet 16', 'Elite 8', 'Final Four', 'Reach championship', 'Win it all'];

function futureValue(ra) {
  if (!ra) return 0;
  var r32 = ra[0] || 0;
  if (r32 <= 0) return 0;
  var pNC = ra[4] || 0, pF4 = ra[3] || 0, pE8 = ra[2] || 0;
  var sum = pNC + (pF4 - pNC) * (2 / 3) + (pE8 - pF4) * (1 / 4.5);
  return sum / r32;
}

var PROB_TABLE_COLUMNS = [
  { key: 'r32', label: 'Round of 32', idx: 0 },
  { key: 's16', label: 'Sweet 16', idx: 1 },
  { key: 'e8', label: 'Elite 8', idx: 2 },
  { key: 'f4', label: 'Final Four', idx: 3 },
  { key: 'champ', label: 'Reach championship', idx: 4 },
  { key: 'win', label: 'Win it all', idx: 5 },
  { key: 'futureValue', label: 'Future value', fvFormula: true, rawDisplay: true },
  { key: 'loseR32', label: 'P(win R64, lose R32)', wlnKey: 'r1' },
  { key: 'loseS16', label: 'P(win R32, lose S16)', wlnKey: 'r2' },
  { key: 'loseR32orS16', label: 'P(lose in R32 or S16)', wlnSum: ['r1', 'r2'] },
  { key: 'loseE8', label: 'P(win S16, lose E8)', wlnKey: 'r3' },
  { key: 'loseF4', label: 'P(win E8, lose F4)', wlnKey: 'r4' },
  { key: 'loseFinal', label: 'P(win F4, lose Final)', wlnKey: 'r5' }
];

function updateProbTable(results) {
  var wrap = document.getElementById('probTableWrap');
  var tbody = document.getElementById('probTable') && document.getElementById('probTable').querySelector('tbody');
  if (!wrap || !tbody) return;

  if (!results || !results.reachAtLeast) {
    wrap.classList.remove('visible');
    return;
  }

  var allTeams = Object.keys(results.reachAtLeast);
  var teams = allTeams.filter(function(name) {
    var ra = results.reachAtLeast[name];
    return ra && ra[5] > 1e-6;
  });
  if (teams.length === 0) {
    wrap.classList.remove('visible');
    return;
  }

  var sortKey = wrap.getAttribute('data-sort') || 'win';
  var sortDir = wrap.getAttribute('data-sort-dir') || 'desc';

  function getSortVal(teamName) {
    var ra = results.reachAtLeast[teamName];
    var wln = results.winRoundLoseNext && results.winRoundLoseNext[teamName];
    if (!ra) return sortKey === 'team' ? teamName : 0;
    if (sortKey === 'team') return teamName.toLowerCase();
    var col = PROB_TABLE_COLUMNS.filter(function(c) { return c.key === sortKey; })[0];
    if (!col) return 0;
    if (col.wlnKey && wln) return wln[col.wlnKey] || 0;
    if (col.wlnSum && wln) {
      var s = 0;
      for (var i = 0; i < col.wlnSum.length; i++) s += wln[col.wlnSum[i]] || 0;
      return s;
    }
    if (col.fvFormula && ra) return futureValue(ra);
    return col.idx != null ? (ra[col.idx] || 0) : 0;
  }

  teams.sort(function(a, b) {
    var va = getSortVal(a);
    var vb = getSortVal(b);
    if (typeof va === 'string') return sortDir === 'asc' ? (va < vb ? -1 : 1) : (va > vb ? -1 : 1);
    if (sortDir === 'asc') return va - vb;
    return vb - va;
  });

  tbody.innerHTML = '';
  teams.forEach(function(teamName) {
    var ra = results.reachAtLeast[teamName];
    var tr = document.createElement('tr');
    var teamCell = document.createElement('td');
    teamCell.className = 'prob-team-cell';
    var img = document.createElement('img');
    img.className = 'team-logo';
    img.src = LOGO_PATH + teamName + '.png';
    img.alt = '';
    img.onerror = function() { this.style.display = 'none'; };
    teamCell.appendChild(img);
    teamCell.appendChild(document.createTextNode(teamName));
    tr.appendChild(teamCell);

    PROB_TABLE_COLUMNS.forEach(function(col) {
      var td = document.createElement('td');
      td.className = 'num';
      var val = null;
      var wln = results.winRoundLoseNext && results.winRoundLoseNext[teamName];
      if (col.wlnKey && wln) {
        val = wln[col.wlnKey];
      } else if (col.wlnSum && wln) {
        val = 0;
        for (var i = 0; i < col.wlnSum.length; i++) val += wln[col.wlnSum[i]] || 0;
      } else if (col.fvFormula && ra) {
        val = futureValue(ra);
      } else if (ra && col.idx != null) {
        val = ra[col.idx];
      }
      td.textContent = val != null ? (col.rawDisplay ? val.toFixed(3) : Math.round(val * 100) + '%') : '—';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  var headers = document.querySelectorAll('#probTable th[data-sort]');
  headers.forEach(function(th) {
    th.classList.remove('sorted-asc', 'sorted-desc');
    if (th.getAttribute('data-sort') === sortKey) {
      th.classList.add('sorted-' + sortDir);
    }
  });

  wrap.classList.add('visible');
}

function setupCopyTableCsv() {
  var btn = document.getElementById('copyTableCsvBtn');
  if (!btn) return;
  btn.onclick = function() {
    var table = document.getElementById('probTable');
    if (!table) return;
    var rows = [];
    var ths = table.querySelectorAll('thead th');
    if (ths.length) {
      var headerCells = [];
      for (var i = 0; i < ths.length; i++) headerCells.push(escapeCsv(ths[i].textContent.trim()));
      rows.push(headerCells.join(','));
    }
    var trs = table.querySelectorAll('tbody tr');
    for (var r = 0; r < trs.length; r++) {
      var tds = trs[r].querySelectorAll('td');
      var cells = [];
      for (var c = 0; c < tds.length; c++) cells.push(escapeCsv(tds[c].textContent.trim()));
      rows.push(cells.join(','));
    }
    var csv = rows.join('\r\n');
    navigator.clipboard.writeText(csv).then(function() {
      btn.textContent = 'Copied!';
      setTimeout(function() { btn.textContent = 'Copy as CSV'; }, 2000);
    }).catch(function() {
      btn.textContent = 'Copy failed';
      setTimeout(function() { btn.textContent = 'Copy as CSV'; }, 2000);
    });
  };
  function escapeCsv(str) {
    if (str.indexOf(',') >= 0 || str.indexOf('"') >= 0 || str.indexOf('\n') >= 0)
      return '"' + str.replace(/"/g, '""') + '"';
    return str;
  }
}

function setupProbTableSorting() {
  var wrap = document.getElementById('probTableWrap');
  var headers = document.querySelectorAll('#probTable th[data-sort]');
  headers.forEach(function(th) {
    th.onclick = function() {
      var key = th.getAttribute('data-sort');
      var current = wrap.getAttribute('data-sort');
      var dir = (key === current && wrap.getAttribute('data-sort-dir') === 'desc') ? 'asc' : 'desc';
      wrap.setAttribute('data-sort', key);
      wrap.setAttribute('data-sort-dir', dir);
      var results = window.bracketSimResults;
      if (results) updateProbTable(results);
    };
  });
}

function showSimTooltip(heading, teamName, node, x, y) {
  var tooltip = document.getElementById('simTooltip');
  if (!tooltip) return;
  var results = window.bracketSimResults;
  var ra = (results && results.reachAtLeast && results.reachAtLeast[teamName]) || [];
  var lines = [heading];
  for (var i = 0; i < ra.length && i < ROUND_LABELS.length; i++) {
    lines.push(ROUND_LABELS[i] + ': ' + Math.round(ra[i] * 100) + '%');
  }
  if (ra.length && isDeepestAdvancedNode(node) && results.winRoundLoseNext && results.winRoundLoseNext[teamName]) {
    var wln = results.winRoundLoseNext[teamName];
    var pLoseNext = null;
    if (node.round >= 1 && node.round <= 5 && wln['r' + node.round] != null) {
      pLoseNext = wln['r' + node.round];
    } else if (node.round === 6 && ra[5] != null) {
      pLoseNext = Math.max(0, ra[5] - (wln.champ || 0));
    }
    if (pLoseNext != null) {
      lines.push('P(lose next): ' + Math.round(pLoseNext * 100) + '%');
    }
  }
  tooltip.textContent = lines.join('\n');
  tooltip.classList.add('visible');
  tooltip.style.left = Math.max(4, Math.min(x + 12, window.innerWidth - tooltip.offsetWidth - 8)) + 'px';
  tooltip.style.top = Math.max(4, Math.min(y + 12, window.innerHeight - tooltip.offsetHeight - 8)) + 'px';
}

function hideSimTooltip() {
  var tooltip = document.getElementById('simTooltip');
  if (tooltip) tooltip.classList.remove('visible');
}

function isBurnedAtRound(grayedTeams, teamName, round) {
  var burnRound = grayedTeams.get && grayedTeams.get(teamName);
  return burnRound != null && round >= burnRound;
}

/* Column headings, by the round of the teams playing in the game. */
var GAME_ROUND_NAMES = { 1: 'R64', 2: 'R32', 3: 'Sweet 16', 4: 'Elite 8', 5: 'Final Four', 6: 'Final' };
var CARD_WIDTH = 62;
var CARD_HEIGHT = 52;
var CARD_GAP = 10;
var ROW_HEIGHT = 58;
var HEAD_HEIGHT = 42;

/* A game's two feeders, top of the screen first. */
function feedersTopFirst(node) {
  var kids = (node.children || []).slice();
  if (node.gid >= 125) return kids; /* buildtree sets the Final Four order */
  var descending = node.region === 'east' || node.region === 'midwest';
  return kids.sort(function(a, b) { return descending ? b.gid - a.gid : a.gid - b.gid; });
}

/* One side's games by round, outermost round first, each top to bottom. */
function sideRounds(semi, leafRound) {
  var rounds = [[semi]];
  while (rounds[0][0].round > leafRound + 1) {
    var outer = [];
    rounds[0].forEach(function(g) { outer = outer.concat(feedersTopFirst(g)); });
    rounds.unshift(outer);
  }
  return rounds;
}

/* 0 for day 1, 1 for day 2, null if the round isn't split. */
function gameDayIndex(game, size) {
  var feeder = game.children[0];
  var day = getGameDay(feeder.gid, feeder.round, size, feeder);
  return day ? (day === 'day1' ? 0 : 1) : null;
}

/* Vertical centers of one side's games, in card heights, by round and position.
   cols holds each game's day column. Games in different columns may overlap
   vertically, as long as each connector passes between the games of the inner
   column. Ported from layoutSide in ncaa-survivor-lab's viewer.html. */
function layoutSide(cols) {
  var y = [[]], end = [0, 0], line = 0, exit = -1;
  for (var k = 0; k < cols[0].length; k += 2) {
    var pair = cols[0].slice(k, k + 2);
    var step = pair[0] === pair[1] ? 1 : 0.5;
    var top = 0;
    pair.forEach(function(c, i) {
      top = Math.max(top, end[c] - i * step);
      if (c === 1) top = Math.max(top, line - i * step);
    });
    var out = (1 + step) / 2; /* where the pair's shared line leaves */
    var crossing = [];
    if (step === 1) {
      if (pair[0] === 0) crossing.push(out);
    } else {
      pair.forEach(function(c, i) { if (c === 0) crossing.push(i * step + 0.5); });
    }
    /* A line must also clear earlier inner games. An inner first game already ensures it. */
    if (crossing.length && pair[0] === 0) top = Math.max(top, end[1] - crossing[0]);
    top = Math.max(top, exit + 1 - out);
    pair.forEach(function(c, i) {
      y[0].push(top + i * step + 0.5);
      end[c] = top + i * step + 1;
    });
    if (crossing.length) line = top + crossing[crossing.length - 1];
    exit = top + out;
  }
  for (var r = 1; r < cols.length; r++) {
    y.push(cols[r].map(function(_, j) { return (y[r - 1][2 * j] + y[r - 1][2 * j + 1]) / 2; }));
  }
  return y;
}

function makeEl(tag, text, cls) {
  var e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function teamIcon(team, seed) {
  var box = makeEl('span', null, 'icon');
  var img = makeEl('img');
  img.alt = '';
  img.onerror = function() {
    var w = team.name.split(/\s+/);
    img.remove();
    box.insertBefore(document.createTextNode((w.length > 1 ? w[0][0] + w[1][0] : team.name.slice(0, 3)).toUpperCase()), box.firstChild);
    box.classList.add('initials');
  };
  img.src = LOGO_PATH + encodeURIComponent(team.name) + '.png';
  box.appendChild(img);
  if (seed) box.appendChild(makeEl('span', seed, 'seed'));
  return box;
}

/* Draws the bracket into container and returns a function that redraws it. */
function render(root, allNodes, container, grayedTeams, size) {
  var box = document.querySelector(container);
  var leafRound = getLeafRound(size);
  var elos = buildTeamNameToElo(allNodes);
  var seeds = {};
  allNodes.forEach(function(n) {
    if (n.round === leafRound && n.team) seeds[n.team.name] = n.team.seed || getSeedForGid(n.gid);
  });

  /* Positions never change, so work them out once. */
  var sides = root.children.slice().sort(function(a, b) { return isLeftSide(b.gid) - isLeftSide(a.gid); })
    .map(function(semi) { return sideRounds(semi, leafRound); });
  var split = sides[0].map(function(games) { return gameDayIndex(games[0], size) !== null; });
  var first = [], columns = 0;
  split.forEach(function(two) { first.push(columns); columns += two ? 2 : 1; });
  var dayOf = function(game) { return gameDayIndex(game, size) || 0; };
  var ys = sides.map(function(rounds) { return layoutSide(rounds.map(function(games) { return games.map(dayOf); })); });
  var last = split.length - 1;
  var finalY = Math.min(ys[0][last][0], ys[1][last][0]) - 1.5;
  var shift = Math.max(0, 0.5 - finalY);
  var lowest = Math.max.apply(null, [finalY].concat(ys[0][0], ys[1][0]));
  var STEP = CARD_WIDTH + CARD_GAP;
  var width = columns * 2 * STEP - CARD_GAP;
  var py = function(y) { return HEAD_HEIGHT + (y + shift) * ROW_HEIGHT; };
  var height = py(lowest + 0.5);

  function teamRow(feeder, opponent, game) {
    var team = feeder.team;
    if (!team) {
      var blank = makeEl('div', null, 'team');
      blank.appendChild(makeEl('span', null, 'icon empty'));
      return blank;
    }
    var row = makeEl('button', null, 'team');
    row.type = 'button';
    row.setAttribute('data-gid', feeder.gid);
    var won = game.team && game.team.name === team.name;
    var burned = isBurnedAtRound(grayedTeams, team.name, feeder.round);
    if (game.team) row.classList.add(won ? 'won' : 'lost');
    if (burned) row.classList.add('burned');
    row.setAttribute('aria-pressed', !!won);
    var p = opponent.team ? eloWinProb(elos[team.name], elos[opponent.team.name]) : null;
    var pText = p == null ? '' : Math.round(p * 100) + '%';
    var seed = seeds[team.name];
    row.setAttribute('aria-label', (seed ? seed + ' ' : '') + team.name + (pText ? ', ' + pText + ' to win' : '') + (burned ? ', burned' : ''));
    row.appendChild(teamIcon(team, seed));
    row.appendChild(makeEl('span', pText, 'num'));
    row.onclick = function(evt) {
      if (evt.ctrlKey || evt.metaKey) {
        if (grayedTeams.has(team.name)) grayedTeams.delete(team.name);
        else grayedTeams.set(team.name, feeder.round);
        update();
      } else {
        advanceTeam(feeder, update);
      }
    };
    var heading = (seed ? seed + ' ' : '') + team.name + (elos[team.name] != null ? ' (Elo ' + Math.round(elos[team.name]) + ')' : '');
    row.onpointermove = function(evt) { showSimTooltip(heading, team.name, feeder, evt.clientX, evt.clientY); };
    row.onpointerleave = hideSimTooltip;
    row.onfocus = function() {
      if (!row.matches(':focus-visible')) return;
      var r = row.getBoundingClientRect();
      showSimTooltip(heading, team.name, feeder, r.right, r.bottom);
    };
    row.onblur = hideSimTooltip;
    return row;
  }

  function update() {
    var focused = box.contains(document.activeElement) ? document.activeElement.getAttribute('data-gid') : null;
    hideSimTooltip();
    box.textContent = '';
    box.style.width = width + 'px';
    box.style.height = height + 'px';

    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('aria-hidden', 'true');
    box.appendChild(svg);

    function line(points) {
      var e = document.createElementNS(NS, 'polyline');
      e.setAttribute('points', points.map(function(p) { return p.join(); }).join(' '));
      svg.appendChild(e);
    }
    function put(e, x, y, w) {
      e.style.left = x + 'px';
      e.style.top = y + 'px';
      e.style.width = w + 'px';
      box.appendChild(e);
    }
    function place(game, x, y) {
      var card = makeEl('div', null, 'game');
      var f = feedersTopFirst(game);
      if (game === root) f.sort(function(a, b) { return isLeftSide(b.gid) - isLeftSide(a.gid); });
      card.appendChild(teamRow(f[0], f[1], game));
      card.appendChild(teamRow(f[1], f[0], game));
      card.style.height = CARD_HEIGHT + 'px';
      put(card, x, py(y) - CARD_HEIGHT / 2, CARD_WIDTH);
    }

    sides.forEach(function(rounds, side) {
      var X = function(v) { return side ? width - v : v; };
      var left = function(x, w) { return side ? width - x - w : x; };
      rounds.forEach(function(games, i) {
        var span = (split[i] ? 2 : 1) * STEP - CARD_GAP;
        put(makeEl('div', GAME_ROUND_NAMES[leafRound + i], 'head'), left(first[i] * STEP, span), 4, span);
        if (split[i]) [0, 1].forEach(function(d) {
          put(makeEl('div', 'day ' + (d + 1), 'head'), left((first[i] + d) * STEP, CARD_WIDTH), 20, CARD_WIDTH);
        });
        games.forEach(function(game, k) {
          var x = (first[i] + dayOf(game)) * STEP, y = ys[side][i][k];
          if (i < last) {
            var mate = games[k ^ 1], next = rounds[i + 1][k >> 1];
            var elbow = (first[i] + Math.max(dayOf(game), dayOf(mate))) * STEP + CARD_WIDTH + CARD_GAP / 2;
            var to = (first[i + 1] + dayOf(next)) * STEP, y2 = py(ys[side][i + 1][k >> 1]);
            line([[X(x + CARD_WIDTH), py(y)], [X(elbow), py(y)], [X(elbow), y2], [X(to), y2]]);
          } else {
            line([[X(x + CARD_WIDTH), py(y)], [width / 2, py(y)], [width / 2, py(finalY)]]);
          }
          place(game, left(x, CARD_WIDTH), y);
          if (i === last - 1) { /* the region's own final */
            put(makeEl('div', game.region.charAt(0).toUpperCase() + game.region.slice(1), 'head region'),
              left(x, CARD_WIDTH), py(y) - CARD_HEIGHT / 2 - 18, CARD_WIDTH);
          }
        });
      });
    });
    put(makeEl('div', GAME_ROUND_NAMES[6], 'head'), (width - CARD_WIDTH) / 2, py(finalY) - CARD_HEIGHT / 2 - 18, CARD_WIDTH);
    place(root, (width - CARD_WIDTH) / 2, finalY);

    if (focused) {
      var again = box.querySelector('[data-gid="' + focused + '"]');
      if (again) again.focus({ preventScroll: true });
    }
  }

  update();
  return update;
}

function main(teams, size) {
  size = size || 64;
  var grayedTeams = new Map(); // teamName -> round where burn starts (grayed from that round forward)

  var root = buildtree(teams, size);
  setParents(root, null);
  if (size === 16 && window.__sweet16MatchupsRaw && window.__sweet16BracketJson) {
    assignSweet16Matchups(root, window.__sweet16MatchupsRaw, window.__sweet16BracketJson);
  }
  var allNodes = collectNodes(root);

  var currentUpdate = render(root, allNodes, '#bracket', grayedTeams, size);

  window.bracketRandom = function() {
    window.bracketReset();
    var nodesWithChildren = allNodes.filter(function(n) {
      return n.children && n.children.length > 0;
    });
    nodesWithChildren.sort(function(a, b) { return a.round - b.round; });
    nodesWithChildren.forEach(function(node) {
      var idx = Math.random() < 0.5 ? 0 : 1;
      node.team = node.children[idx].team;
    });
    currentUpdate();
  };

  window.bracketReset = function() {
    grayedTeams.clear();
    function clearWinners(node) {
      var hasChildren = node.children && node.children.length > 0;
      if (hasChildren) node.team = undefined;
      if (node.children) {
        node.children.forEach(clearWinners);
      }
    }
    clearWinners(root);
    currentUpdate();
  };

  window.bracketExportState = function() {
    return serializeState(root, grayedTeams);
  };
  window.bracketImportState = function(state) {
    var result = applyState(root, grayedTeams, state, allNodes, size);
    if (result.valid) {
      currentUpdate();
      return { success: true };
    }
    return { success: false, error: result.error };
  };

  var simulateBtn = document.getElementById('simulateBtn');
  var simulateStatus = document.getElementById('simulateStatus');
  if (simulateBtn && simulateStatus) {
    simulateBtn.onclick = function() {
      simulateBtn.disabled = true;
      simulateStatus.textContent = 'Running…';
      var startTime = performance.now();
      var done = function(result) {
        var elapsed = (performance.now() - startTime) / 1000;
        var elapsedStr = elapsed >= 1 ? elapsed.toFixed(2) + 's' : (elapsed * 1000).toFixed(0) + 'ms';
        var timestamp = new Date().toLocaleTimeString();
        if (result && result.error) {
          simulateStatus.textContent = result.error + ' — ' + timestamp + ' — ' + elapsedStr;
        } else {
          window.bracketSimResults = result;
          updateProbTable(result);
          var msg = 'Done (' + (result ? result.nsims : 0) + ' sims';
          if (result && result.fromPartialState) msg += ', from current bracket';
          msg += ') — ' + timestamp + ' — ' + elapsedStr;
          simulateStatus.textContent = msg;
        }
        simulateBtn.disabled = false;
      };
      window.BracketSimulation.run(allNodes, 100000, function(err, result) {
        if (err) {
          simulateStatus.textContent = 'Workers failed, running on main thread…';
          setTimeout(function() {
            done(window.BracketSimulation.run(allNodes, 100000));
          }, 0);
        } else {
          done(result);
        }
      });
    };
  }
}

var fullTeams = null;

setupProbTableSorting();
setupCopyTableCsv();

function runDefaultFlatBracketBoot() {
  var sz = typeof window.FLAT_BRACKET_SIZE === 'number' ? window.FLAT_BRACKET_SIZE : 64;
  if (sz === 16 && window.__sweet16MatchupsRaw && window.__sweet16BracketJson) {
    var d = window.__sweet16BracketJson;
    fullTeams = (d.south && typeof d.south['1'] === 'object' && d.south['1'].name)
      ? loadTeams(d) : loadTeams(d || {});
    main(fullTeams, 16);
    return;
  }
  queue()
    .defer(d3.json, '../bracket.json')
    .await(function(err, data) {
      if (err || !data) {
        d3.json('../teams.json', function(e2, t) {
          fullTeams = t ? loadTeams(t) : loadTeams({});
          main(fullTeams, sz);
        });
      } else {
        fullTeams = (data.south && typeof data.south['1'] === 'object' && data.south['1'].name)
          ? loadTeams(data) : loadTeams(data);
        main(fullTeams, sz);
      }
    });
}

if (typeof window !== 'undefined') {
  window.runDefaultFlatBracketBoot = runDefaultFlatBracketBoot;
}
if (typeof window !== 'undefined' && window.FLAT_BRACKET_SKIP_DEFAULT_BOOT) {
  /* flat_bracket_s16 loads matchups then calls runDefaultFlatBracketBoot() */
} else {
  runDefaultFlatBracketBoot();
}

document.getElementById('resetBtn').onclick = function() {
  if (window.bracketReset) window.bracketReset();
};

document.getElementById('randomBtn').onclick = function() {
  if (window.bracketRandom) window.bracketRandom();
};

(function setupExportImport() {
  var exportBtn = document.getElementById('exportBtn');
  var importBtn = document.getElementById('importBtn');
  var importModal = document.getElementById('importModal');
  var importPasteArea = document.getElementById('importPasteArea');
  var importFileInput = document.getElementById('importFileInput');
  var importError = document.getElementById('importError');
  var importApplyBtn = document.getElementById('importApplyBtn');
  var importCancelBtn = document.getElementById('importCancelBtn');

  if (exportBtn) {
    exportBtn.onclick = function() {
      if (!window.bracketExportState) return;
      var state = window.bracketExportState();
      var json = JSON.stringify(state, null, 2);
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'bracket-state.json';
      a.click();
      URL.revokeObjectURL(url);
    };
  }

  function tryImport(jsonStr) {
    var errEl = importError;
    errEl.style.display = 'none';
    errEl.textContent = '';
    try {
      var state = JSON.parse(jsonStr);
      if (!window.bracketImportState) {
        errEl.textContent = 'Bracket not ready yet.';
        errEl.style.display = 'block';
        return;
      }
      var result = window.bracketImportState(state);
      if (result.success) {
        importModal.classList.remove('visible');
        importPasteArea.value = '';
        importFileInput.value = '';
      } else {
        errEl.textContent = result.error || 'Import failed.';
        errEl.style.display = 'block';
      }
    } catch (e) {
      errEl.textContent = 'Invalid JSON: ' + (e.message || String(e));
      errEl.style.display = 'block';
    }
  }

  if (importBtn) {
    importBtn.onclick = function() {
      importModal.classList.add('visible');
      importError.style.display = 'none';
      importPasteArea.value = '';
      importFileInput.value = '';
      importPasteArea.focus();
    };
  }

  if (importFileInput) {
    importFileInput.onchange = function() {
      var file = this.files && this.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function() {
        importPasteArea.value = reader.result || '';
      };
      reader.readAsText(file);
    };
  }

  if (importApplyBtn) {
    importApplyBtn.onclick = function() {
      var text = importPasteArea.value.trim();
      if (!text) {
        importError.textContent = 'Paste JSON or select a file.';
        importError.style.display = 'block';
        return;
      }
      tryImport(text);
    };
  }

  if (importCancelBtn) {
    importCancelBtn.onclick = function() {
      importModal.classList.remove('visible');
      importPasteArea.value = '';
      importFileInput.value = '';
      importError.style.display = 'none';
    };
  }

  if (importModal) {
    importModal.onclick = function(evt) {
      if (evt.target === importModal) {
        importCancelBtn && importCancelBtn.click();
      }
    };
  }
})();
