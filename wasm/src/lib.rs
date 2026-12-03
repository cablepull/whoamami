// whoamami engine, WebAssembly build. Must give the same answers as src/engine.js, which is the reference.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
// No dependencies. Read beside src/engine.js: the functions keep the same names and order.

mod json;
use json::{obj, J};
use std::collections::HashMap;

const VERSION: &str = "0.1.0";
const CATALOG: &str = include_str!("catalog.json");
const CLASSES: [&str; 8] = ["controlPlane", "identityAndAccess", "runtimeSensor", "eventStore", "derivedAnalyzer", "declaredRecord", "humanAdjudication", "referenceKnowledge"];
const ORDER_DEFAULT: [&str; 6] = ["controlPlane", "identityAndAccess", "runtimeSensor", "eventStore", "derivedAnalyzer", "declaredRecord"];
const ORDER_IDENTITY: [&str; 6] = ["identityAndAccess", "controlPlane", "runtimeSensor", "eventStore", "derivedAnalyzer", "declaredRecord"];
const ORDER_DECLARED: [&str; 6] = ["declaredRecord", "identityAndAccess", "controlPlane", "runtimeSensor", "eventStore", "derivedAnalyzer"];
const ORDER_USAGE: [&str; 6] = ["eventStore", "runtimeSensor", "identityAndAccess", "controlPlane", "derivedAnalyzer", "declaredRecord"];
const ATTR_IDENTITY: [&str; 8] = ["mfa", "status", "lastAuth", "privileged", "createdAt", "rotatedAt", "expiresAt", "strength"];
const ATTR_DECLARED: [&str; 10] = ["owner", "employment", "manager", "department", "approvedBy", "reviewedAt", "justification", "classification", "criticality", "purpose"];
const ATTR_USAGE: [&str; 2] = ["lastUsed", "useCount"];
const PRINCIPALS: [&str; 6] = ["human", "service", "agent", "device", "external", "anonymous"];
const NODE_KINDS: [&str; 11] = ["human", "service", "agent", "device", "external", "anonymous", "group", "role", "credential", "authority", "resource"];
const EDGE_KINDS: [&str; 12] = ["memberOf", "assumes", "grants", "holds", "stores", "authenticatesAs", "runsAs", "issuesFor", "federates", "provisions", "contains", "owns"];
const EFFECTS: [&str; 3] = ["allow", "deny", "limit"];
const ASSIGNMENTS: [&str; 4] = ["standing", "eligible", "jit", "breakGlass"];
const ACTIONS: [&str; 6] = ["read", "write", "execute", "delete", "use", "admin"];
const A_READ: u8 = 1;
const A_WRITE: u8 = 2;
const A_EXEC: u8 = 4;
const A_USE: u8 = 16;
const A_ADMIN: u8 = 32;
const A_ALL: u8 = 63;
const A_HARM: u8 = 46;
const FINDINGS: [[&str; 3]; 19] = [
    ["publicAccess", "leastExposure", "high"], ["externalAccess", "leastExposure", "medium"], ["escalationPath", "privilegeEscalation", "high"], ["hazardousPermission", "privilegeEscalation", "medium"],
    ["standingPrivilege", "zeroStandingPrivilege", "medium"], ["broadGrant", "leastPrivilege", "medium"], ["unusedPrivilege", "leastPrivilege", "medium"],
    ["sodViolation", "separationOfDuties", "high"], ["weakAuthentication", "strongAuthentication", "high"], ["exposedCredential", "credentialHygiene", "high"],
    ["sharedCredential", "credentialHygiene", "medium"], ["staleCredential", "credentialHygiene", "low"], ["lifecycleMismatch", "lifecycle", "high"],
    ["dormantIdentity", "lifecycle", "low"], ["localAccount", "lifecycle", "medium"], ["orphanIdentity", "accountability", "medium"], ["reviewOverdue", "accessReview", "low"],
    ["sourceConflict", "provenance", "medium"], ["unsourced", "provenance", "low"],
];

fn js(v: &str) -> J { J::Str(v.to_string()) }
fn jn(v: f64) -> J { J::Num(v) }
fn jb(v: bool) -> J { J::Bool(v) }
fn jarr(v: &[String]) -> J { J::Arr(v.iter().map(|x| js(x)).collect()) }
fn has(list: &[&str], x: &str) -> bool { list.contains(&x) }
fn hass(list: &[String], x: &str) -> bool { list.iter().any(|y| y == x) }
fn text(v: &J) -> String { v.text().to_string() }
fn num(v: &J, d: f64) -> f64 { match v { J::Num(x) if x.is_finite() && *x >= 0.0 => *x, _ => d } }
fn scalar(v: &J) -> bool { matches!(v, J::Str(_) | J::Bool(_)) || matches!(v, J::Num(x) if x.is_finite()) }
fn same(a: &J, b: &J) -> bool {
    match (a, b) { (J::Str(x), J::Str(y)) => x == y, (J::Num(x), J::Num(y)) => x == y, (J::Bool(x), J::Bool(y)) => x == y, _ => false }
}
fn strings(v: &J) -> Vec<String> { v.arr().iter().filter_map(|x| x.as_str()).filter(|x| !x.is_empty()).map(|x| x.to_string()).collect() }
/// JavaScript's String(value) for the scalars a claim can carry.
fn to_text(v: &J) -> String {
    match v {
        J::Str(t) => t.clone(),
        J::Bool(b) => b.to_string(),
        J::Num(x) => if x.fract() == 0.0 && x.abs() < 1e15 { format!("{}", *x as i64) } else { format!("{}", x) },
        _ => String::new(),
    }
}
fn category_of(kind: &str) -> &'static str {
    if has(&PRINCIPALS, kind) { "principal" } else if kind == "group" || kind == "role" { "collection" } else if kind == "resource" { "resource" } else { "trust" }
}

/// 'YYYY-MM-DDTHH:MM:SSZ' to seconds since 1970, or -1.
fn parse_time(v: &J) -> i64 {
    let s = match v.as_str() { Some(s) => s.as_bytes(), None => return -1 };
    if s.len() != 20 { return -1; }
    let pat = b"dddd-dd-ddTdd:dd:ddZ";
    for i in 0..20 { if pat[i] == b'd' { if !s[i].is_ascii_digit() { return -1; } } else if s[i] != pat[i] { return -1; } }
    let n = |a: usize, b: usize| -> i64 { let mut v = 0i64; for k in a..b { v = v * 10 + (s[k] - 48) as i64; } v };
    let (y, m, d, hh, mm, ss) = (n(0, 4), n(5, 7), n(8, 10), n(11, 13), n(14, 16), n(17, 19));
    if !(1..=12).contains(&m) || !(1..=31).contains(&d) || hh > 23 || mm > 59 || ss > 59 { return -1; }
    let yy = if m <= 2 { y - 1 } else { y };
    let era = yy.div_euclid(400);
    let yoe = yy - era * 400;
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    (era * 146097 + doe - 719468) * 86400 + hh * 3600 + mm * 60 + ss
}

fn authority(attribute: &str) -> &'static [&'static str; 6] {
    if has(&ATTR_IDENTITY, attribute) { &ORDER_IDENTITY } else if has(&ATTR_DECLARED, attribute) { &ORDER_DECLARED } else if has(&ATTR_USAGE, attribute) { &ORDER_USAGE } else { &ORDER_DEFAULT }
}

/* ------------------------------------------------------------------ schemes */

fn lower(c: u16, fold: bool) -> i32 { if fold && (65..=90).contains(&c) { c as i32 + 32 } else { c as i32 } }
/// Glob over a permission name. '*' matches any run; '\*' is a literal star. Compared by UTF-16 unit, as JavaScript does.
fn glob(pattern: &str, text: &str, fold: bool) -> bool {
    let pu: Vec<u16> = pattern.encode_utf16().collect();
    let mut p: Vec<i32> = Vec::new();
    let mut i = 0;
    while i < pu.len() {
        let c = pu[i];
        if c == 92 && i + 1 < pu.len() { i += 1; p.push(lower(pu[i], fold)); i += 1; continue; }
        p.push(if c == 42 { -1 } else { lower(c, fold) });
        i += 1;
    }
    let t: Vec<i32> = text.encode_utf16().map(|c| lower(c, fold)).collect();
    let (mut pi, mut ti, mut star, mut mark) = (0usize, 0usize, usize::MAX, 0usize);
    while ti < t.len() {
        if pi < p.len() && p[pi] == -1 { star = pi; pi += 1; mark = ti; }
        else if pi < p.len() && p[pi] == t[ti] { pi += 1; ti += 1; }
        else if star != usize::MAX { pi = star + 1; mark += 1; ti = mark; }
        else { return false; }
    }
    while pi < p.len() && p[pi] == -1 { pi += 1; }
    pi == p.len()
}
#[derive(Clone)]
struct Rule { pattern: String, actions: Vec<String>, hazard: String }
#[derive(Clone)]
struct SetDef { name: String, permissions: Vec<String>, actions: Option<Vec<String>>, hazards: Vec<String> }
#[derive(Clone)]
struct Scheme { fold: bool, has_fold: bool, rules: Vec<Rule>, sets: Vec<SetDef> }
fn read_scheme(s: &J) -> Scheme {
    Scheme {
        fold: s.get("caseInsensitive").is_true(), has_fold: matches!(s.get("caseInsensitive"), J::Bool(_)),
        rules: s.get("rules").arr().iter().filter(|r| r.is_obj() && r.get("match").as_str().is_some()).map(|r| Rule { pattern: text(r.get("match")), actions: strings(r.get("actions")), hazard: text(r.get("hazard")) }).collect(),
        sets: s.get("sets").arr().iter().filter(|x| x.is_obj() && !x.get("name").text().is_empty()).map(|x| SetDef {
            name: text(x.get("name")), permissions: strings(x.get("permissions")), actions: if matches!(x.get("actions"), J::Arr(_)) { Some(strings(x.get("actions"))) } else { None }, hazards: strings(x.get("hazards")),
        }).collect(),
    }
}
fn scheme_table(ds: &J) -> HashMap<String, Scheme> {
    let mut table: HashMap<String, Scheme> = HashMap::new();
    if let Some(cat) = json::parse(CATALOG) { for s in cat.arr() { if s.is_obj() && !s.get("id").text().is_empty() { table.insert(text(s.get("id")), read_scheme(s)); } } }
    for s in ds.get("schemes").arr() {
        if !s.is_obj() || s.get("id").text().is_empty() { continue; }
        let mut mine = read_scheme(s);
        if let Some(base) = table.get(s.get("id").text()) {
            mine.rules.extend(base.rules.iter().cloned()); mine.sets.extend(base.sets.iter().cloned());
            if !mine.has_fold { mine.fold = base.fold; }
        }
        table.insert(text(s.get("id")), mine);
    }
    table
}

/* -------------------------------------------------------------------- model */

struct Feed { id: String, name: String, class: String, derivation: &'static str, upstream: Vec<String>, mechanism: String, refresh: f64, collector: String, version: String, root_ix: Vec<usize>, observer: bool }
struct Realm { id: String, name: String, kind: String, parent: String, depth: usize }
struct Claim { attribute: String, value: J, feed: usize, time: i64, observed_at: String, evidence: Option<[String; 4]>, method: String }
struct Adj { attribute: String, value: J, author: String, time: i64, decided_at: String, note: String }
struct ClaimOut { feed: String, value: J, observed_at: String, age: i64, stale: bool, method: String, evidence: Option<[String; 4]> }
struct Attr { name: String, value: J, status: &'static str, corroboration: usize, stale: bool, by: String, author: String, decided_at: String, note: String, claims: Vec<ClaimOut> }
#[derive(Default)]
struct Subject { claims: Vec<Claim>, adj: Vec<Adj>, attrs: Vec<Attr> }
struct Node { id: String, kind: String, name: String, realm: String, typ: String, form: String, crown: bool, refr: String, principal: bool, removed: bool, s: Subject, federated_by: Vec<String>, provisioned_by: Vec<String> }
struct Cond { kind: String, key: String, op: String, value: J }
struct Edge {
    id: String, kind: String, from: i64, from_realm: String, to: i64, to_realm: String, protocol: String, actions: Vec<String>, mask: u8, wild: bool, free: Vec<String>,
    scheme: String, permissions: Vec<String>, sets: Vec<String>, hazards: Vec<String>, unmapped: Vec<String>, resolved: Vec<String>, effect: String, inherit: bool,
    conditions: Vec<Cond>, kinds: Vec<String>, assignment: String, mode: String, basis: String, valid_from: String, valid_to: String, vf: i64, vt: i64, state: &'static str, usage: &'static str, s: Subject,
}
struct Duty { id: String, name: String, a: Vec<(usize, String)>, b: Vec<(usize, String)> }
struct Ctx {
    problems: Vec<[String; 3]>, ok: bool, as_of: i64, as_of_text: String, feeds: Vec<Feed>, feed_ix: HashMap<String, usize>, realms: Vec<Realm>, realm_ix: HashMap<String, usize>,
    nodes: Vec<Node>, node_ix: HashMap<String, usize>, edges: Vec<Edge>, edge_ix: HashMap<String, usize>, duties: Vec<Duty>, dormant: f64, cred_max: f64, review: f64,
    out: Vec<Vec<usize>>, inc: Vec<Vec<usize>>, from_realm: HashMap<String, Vec<usize>>, guards: Vec<usize>,
}
impl Ctx {
    fn problem(&mut self, level: &str, path: String, message: &str) { self.problems.push([level.to_string(), path, message.to_string()]); }
    fn node_of(&self, v: &J) -> Option<usize> { v.as_str().and_then(|k| self.node_ix.get(k).copied()) }
    fn edge_of(&self, v: &J) -> Option<usize> { v.as_str().and_then(|k| self.edge_ix.get(k).copied()) }
    fn in_realm(&self, node: usize, realm_id: &str) -> bool {
        let mut r = self.nodes[node].realm.as_str();
        let mut g = 0;
        while !r.is_empty() && g < 64 { g += 1; if r == realm_id { return true; } r = self.realms[self.realm_ix[r]].parent.as_str(); }
        false
    }
}
fn shown<'a>(s: &'a Subject, name: &str) -> Option<&'a J> { s.attrs.iter().find(|a| a.name == name).map(|a| &a.value) }
fn is_str(v: Option<&J>, want: &str) -> bool { matches!(v, Some(J::Str(t)) if t == want) }

fn prepare(ds: &J) -> Ctx {
    let mut c = Ctx { problems: vec![], ok: false, as_of: -1, as_of_text: String::new(), feeds: vec![], feed_ix: HashMap::new(), realms: vec![], realm_ix: HashMap::new(), nodes: vec![], node_ix: HashMap::new(),
        edges: vec![], edge_ix: HashMap::new(), duties: vec![], dormant: 90.0 * 86400.0, cred_max: 90.0 * 86400.0, review: 180.0 * 86400.0, out: vec![], inc: vec![], from_realm: HashMap::new(), guards: vec![] };
    if !ds.is_obj() { c.problem("error", String::new(), "not a dataset"); return c; }
    if ds.get("whoamami").as_str() != Some("1") { c.problem("error", "whoamami".into(), "unsupported version"); return c; }
    let meta = ds.get("meta");
    c.as_of = parse_time(meta.get("asOf")); c.as_of_text = text(meta.get("asOf"));
    if c.as_of < 0 { c.problem("error", "meta.asOf".into(), "bad time"); return c; }
    c.ok = true;
    c.dormant = num(meta.get("dormantDays"), 90.0) * 86400.0; c.cred_max = num(meta.get("credentialMaxAgeDays"), 90.0) * 86400.0; c.review = num(meta.get("reviewDays"), 180.0) * 86400.0;
    let schemes = scheme_table(ds);
    let mut taken: HashMap<String, bool> = HashMap::new();

    for (i, f) in ds.get("feeds").arr().iter().enumerate() {
        let p = format!("feeds[{}]", i);
        let id = f.get("id").text();
        if !f.is_obj() || id.is_empty() { c.problem("error", p, "missing id"); continue; }
        if c.feed_ix.contains_key(id) { c.problem("error", p, "duplicate id"); continue; }
        let class = f.get("class").text();
        if f.get("class").as_str().is_none() || !has(&CLASSES, class) { c.problem("error", p + ".class", "unknown class"); continue; }
        c.feed_ix.insert(id.to_string(), c.feeds.len());
        let name = f.get("name").text();
        c.feeds.push(Feed { id: id.to_string(), name: if name.is_empty() { id.to_string() } else { name.to_string() }, class: class.to_string(), derivation: if f.get("derivation").as_str() == Some("derived") { "derived" } else { "direct" },
            upstream: f.get("upstream").arr().iter().filter_map(|u| u.as_str()).map(|u| u.to_string()).collect(), mechanism: text(f.get("mechanism")), refresh: num(f.get("refreshSeconds"), 0.0),
            collector: text(f.get("collector")), version: text(f.get("version")), root_ix: vec![], observer: false });
    }
    let silent = ["declaredRecord", "humanAdjudication", "referenceKnowledge"];
    for fi in 0..c.feeds.len() {
        let mut seen = vec![false; c.feeds.len()];
        let mut roots: Vec<usize> = vec![];
        let mut stack = vec![fi];
        while let Some(k) = stack.pop() {
            if seen[k] { continue; }
            seen[k] = true;
            let g = &c.feeds[k];
            let ups: Vec<usize> = g.upstream.iter().filter_map(|u| c.feed_ix.get(u).copied()).collect();
            if g.derivation != "derived" || ups.is_empty() { roots.push(k); } else { stack.extend(ups); }
        }
        roots.sort();
        let f = &c.feeds[fi];
        let observer = !has(&silent, &f.class) && !(f.derivation == "derived" && roots.iter().all(|k| has(&silent, &c.feeds[*k].class)) && !roots.contains(&fi));
        c.feeds[fi].root_ix = roots; c.feeds[fi].observer = observer;
    }

    for (i, r) in ds.get("realms").arr().iter().enumerate() {
        let p = format!("realms[{}]", i);
        let id = r.get("id").text();
        if !r.is_obj() || id.is_empty() { c.problem("error", p, "missing id"); continue; }
        if taken.contains_key(id) { c.problem("error", p, "duplicate id"); continue; }
        taken.insert(id.to_string(), true); c.realm_ix.insert(id.to_string(), c.realms.len());
        let name = r.get("name").text();
        c.realms.push(Realm { id: id.to_string(), name: if name.is_empty() { id.to_string() } else { name.to_string() }, kind: text(r.get("kind")), parent: text(r.get("parent")), depth: 0 });
    }
    for i in 0..c.realms.len() {
        if !c.realms[i].parent.is_empty() && !c.realm_ix.contains_key(&c.realms[i].parent) { c.problem("warning", format!("realms[{}].parent", i), "unknown reference"); c.realms[i].parent = String::new(); }
    }
    for i in 0..c.realms.len() {
        let (mut d, mut p, mut guard) = (0usize, c.realms[i].parent.clone(), 0);
        while !p.is_empty() && guard < 64 { guard += 1; d += 1; p = c.realms[c.realm_ix[&p]].parent.clone(); }
        c.realms[i].depth = d;
    }

    for (i, n) in ds.get("nodes").arr().iter().enumerate() {
        let p = format!("nodes[{}]", i);
        let id = n.get("id").text();
        if !n.is_obj() || id.is_empty() { c.problem("error", p, "missing id"); continue; }
        if taken.contains_key(id) { c.problem("error", p, "duplicate id"); continue; }
        let kind = n.get("kind").text();
        if n.get("kind").as_str().is_none() || !has(&NODE_KINDS, kind) { c.problem("error", p + ".kind", "unknown kind"); continue; }
        let mut realm = text(n.get("realm"));
        if !realm.is_empty() && !c.realm_ix.contains_key(&realm) { c.problem("warning", p + ".realm", "unknown reference"); realm = String::new(); }
        taken.insert(id.to_string(), true); c.node_ix.insert(id.to_string(), c.nodes.len());
        let name = n.get("name").text();
        c.nodes.push(Node { id: id.to_string(), kind: kind.to_string(), name: if name.is_empty() { id.to_string() } else { name.to_string() }, realm, typ: text(n.get("type")), form: text(n.get("form")), crown: n.get("crown").is_true(),
            refr: text(n.get("ref")), principal: has(&PRINCIPALS, kind), removed: false, s: Subject::default(), federated_by: vec![], provisioned_by: vec![] });
    }

    for (i, e) in ds.get("edges").arr().iter().enumerate() {
        let p = format!("edges[{}]", i);
        let id = e.get("id").text();
        if !e.is_obj() || id.is_empty() { c.problem("error", p, "missing id"); continue; }
        if taken.contains_key(id) { c.problem("error", p, "duplicate id"); continue; }
        let kind = e.get("kind").text();
        if e.get("kind").as_str().is_none() || !has(&EDGE_KINDS, kind) { c.problem("error", p + ".kind", "unknown kind"); continue; }
        let (mut from, mut to) = (c.node_of(e.get("from")).map(|x| x as i64), c.node_of(e.get("to")).map(|x| x as i64));
        let (mut from_realm, mut to_realm) = (String::new(), String::new());
        if from.is_none() && (kind == "grants" || kind == "assumes") { if let Some(k) = e.get("from").as_str() { if c.realm_ix.contains_key(k) { from = Some(-1); from_realm = k.to_string(); } } }
        if to.is_none() && (kind == "federates" || kind == "provisions") { if let Some(k) = e.get("to").as_str() { if c.realm_ix.contains_key(k) { to = Some(-1); to_realm = k.to_string(); } } }
        let (from, to) = match (from, to) { (Some(a), Some(b)) if !(a < 0 && b < 0) => (a, b), _ => { c.problem("error", p, "unknown reference"); continue; } };
        let effect = if e.has("effect") { e.get("effect").as_str().unwrap_or("\u{0}") } else { "allow" };
        if !has(&EFFECTS, effect) { c.problem("error", p + ".effect", "bad value"); continue; }
        let assignment = if e.has("assignment") { e.get("assignment").as_str().unwrap_or("\u{0}") } else { "standing" };
        if !has(&ASSIGNMENTS, assignment) { c.problem("error", p + ".assignment", "bad value"); continue; }
        let (mut vf, mut vt) = (-1i64, -1i64);
        if e.has("validFrom") { vf = parse_time(e.get("validFrom")); if vf < 0 { c.problem("error", p + ".validFrom", "bad time"); continue; } }
        if e.has("validTo") { vt = parse_time(e.get("validTo")); if vt < 0 { c.problem("error", p + ".validTo", "bad time"); continue; } }
        let (mut mask, mut free, mut acts): (u8, Vec<String>, Vec<String>) = (0, vec![], vec![]);
        fn grant(a: &str, mask: &mut u8, free: &mut Vec<String>) {
            if a == "*" || a == "admin" { *mask |= A_ALL; } else if let Some(k) = ACTIONS.iter().position(|x| *x == a) { *mask |= 1 << k; } else if !hass(free, a) { free.push(a.to_string()); }
        }
        for a in e.get("actions").arr() { if let Some(a) = a.as_str() { if a.is_empty() || hass(&acts, a) { continue; } acts.push(a.to_string()); grant(a, &mut mask, &mut free); } }
        let scheme = text(e.get("scheme"));
        let (perms, sets) = (strings(e.get("permissions")), strings(e.get("sets")));
        let (mut hazards, mut unmapped): (Vec<String>, Vec<String>) = (vec![], vec![]);
        let sc = if scheme.is_empty() { None } else { schemes.get(&scheme) };
        if !scheme.is_empty() && sc.is_none() { c.problem("warning", p.clone() + ".scheme", "unknown scheme"); }
        let mut todo: Vec<String> = vec![];
        for name in &sets {
            let found = sc.and_then(|s| s.sets.iter().find(|x| &x.name == name));
            match found {
                None => { if !hass(&unmapped, name) { unmapped.push(name.clone()); } }
                Some(f) => {
                    for h in &f.hazards { if !hass(&hazards, h) { hazards.push(h.clone()); } }
                    match &f.actions { Some(list) => for a in list { grant(a, &mut mask, &mut free); }, None => todo.extend(f.permissions.iter().cloned()) }
                }
            }
        }
        todo.extend(perms.iter().cloned());
        for q in &todo {
            let rule = sc.and_then(|s| s.rules.iter().find(|r| glob(&r.pattern, q, s.fold)));
            match rule {
                None => { if !hass(&unmapped, q) { unmapped.push(q.clone()); } grant(q, &mut mask, &mut free); }
                Some(r) => { for a in &r.actions { grant(a, &mut mask, &mut free); } if !r.hazard.is_empty() && !hass(&hazards, &r.hazard) { hazards.push(r.hazard.clone()); } }
            }
        }
        let mut resolved: Vec<String> = (0..6).filter(|b| mask & (1 << b) != 0).map(|b| ACTIONS[b].to_string()).collect();
        resolved.extend(free.iter().cloned());
        let (mut conds, mut kinds): (Vec<Cond>, Vec<String>) = (vec![], vec![]);
        for k in e.get("conditions").arr() {
            let kk = k.get("kind").text();
            if !k.is_obj() || kk.is_empty() { continue; }
            conds.push(Cond { kind: kk.to_string(), key: text(k.get("key")), op: text(k.get("op")), value: if scalar(k.get("value")) { k.get("value").clone() } else { js("") } });
            if !hass(&kinds, kk) { kinds.push(kk.to_string()); }
        }
        if (assignment == "eligible" || assignment == "jit") && !hass(&kinds, "activation") { kinds.push("activation".into()); }
        if assignment == "breakGlass" && !hass(&kinds, "breakGlass") { kinds.push("breakGlass".into()); }
        taken.insert(id.to_string(), true); c.edge_ix.insert(id.to_string(), c.edges.len());
        let wild = hass(&acts, "*") || hass(&perms, "*");
        c.edges.push(Edge { id: id.to_string(), kind: kind.to_string(), from, from_realm, to, to_realm, protocol: text(e.get("protocol")), actions: acts, mask, wild, free, scheme, permissions: perms, sets, hazards, unmapped, resolved,
            effect: effect.to_string(), inherit: e.get("inherit").is_true(), conditions: conds, kinds, assignment: assignment.to_string(), mode: text(e.get("mode")), basis: text(e.get("basis")),
            valid_from: text(e.get("validFrom")), valid_to: text(e.get("validTo")), vf, vt, state: "active", usage: "unobserved", s: Subject::default() });
    }

    for (i, cl) in ds.get("claims").arr().iter().enumerate() {
        let p = format!("claims[{}]", i);
        if !cl.is_obj() || cl.get("attribute").text().is_empty() { c.problem("error", p, "bad value"); continue; }
        let (sn, se) = (c.node_of(cl.get("subject")), c.edge_of(cl.get("subject")));
        let f = cl.get("feed").as_str().and_then(|k| c.feed_ix.get(k).copied());
        let f = match (sn.is_some() || se.is_some(), f) { (true, Some(f)) => f, _ => { c.problem("error", p, "unknown reference"); continue; } };
        if !scalar(cl.get("value")) { c.problem("error", p + ".value", "bad value"); continue; }
        let t = parse_time(cl.get("observedAt"));
        if t < 0 { c.problem("error", p + ".observedAt", "bad time"); continue; }
        let ev = cl.get("evidence");
        let evidence = if ev.is_obj() { Some([text(ev.get("ref")), text(ev.get("locator")), text(ev.get("digest")), text(ev.get("collectedAt"))]) } else { None };
        let claim = Claim { attribute: text(cl.get("attribute")), value: cl.get("value").clone(), feed: f, time: t, observed_at: text(cl.get("observedAt")), evidence, method: text(cl.get("method")) };
        if let Some(k) = sn { c.nodes[k].s.claims.push(claim); } else if let Some(k) = se { c.edges[k].s.claims.push(claim); }
    }
    for (i, a) in ds.get("adjudications").arr().iter().enumerate() {
        let p = format!("adjudications[{}]", i);
        if !a.is_obj() || a.get("attribute").text().is_empty() || !scalar(a.get("value")) { c.problem("error", p, "bad value"); continue; }
        let (sn, se) = (c.node_of(a.get("subject")), c.edge_of(a.get("subject")));
        if sn.is_none() && se.is_none() { c.problem("error", p, "unknown reference"); continue; }
        let t = parse_time(a.get("decidedAt"));
        if t < 0 { c.problem("error", p + ".decidedAt", "bad time"); continue; }
        let adj = Adj { attribute: text(a.get("attribute")), value: a.get("value").clone(), author: text(a.get("author")), time: t, decided_at: text(a.get("decidedAt")), note: text(a.get("note")) };
        if let Some(k) = sn { c.nodes[k].s.adj.push(adj); } else if let Some(k) = se { c.edges[k].s.adj.push(adj); }
    }
    for (i, d) in ds.get("duties").arr().iter().enumerate() {
        let p = format!("duties[{}]", i);
        let id = d.get("id").text();
        if !d.is_obj() || id.is_empty() { c.problem("error", p, "missing id"); continue; }
        let side = |list: &J| -> Vec<(usize, String)> { list.arr().iter().filter(|it| it.is_obj() && !it.get("action").text().is_empty()).filter_map(|it| c.node_of(it.get("to")).map(|k| (k, text(it.get("action"))))).collect() };
        let (a, b) = (side(d.get("a")), side(d.get("b")));
        if a.is_empty() || b.is_empty() { c.problem("error", p, "unknown reference"); continue; }
        let name = d.get("name").text();
        c.duties.push(Duty { id: id.to_string(), name: if name.is_empty() { id.to_string() } else { name.to_string() }, a, b });
    }

    for k in 0..c.nodes.len() { let attrs = resolve(&c, &c.nodes[k].s); c.nodes[k].s.attrs = attrs; if matches!(shown(&c.nodes[k].s, "exists"), Some(J::Bool(false))) { c.nodes[k].removed = true; } }
    for k in 0..c.edges.len() {
        let attrs = resolve(&c, &c.edges[k].s); c.edges[k].s.attrs = attrs;
        let e = &c.edges[k];
        let mut state = "active";
        if matches!(shown(&e.s, "exists"), Some(J::Bool(false))) || (e.from >= 0 && c.nodes[e.from as usize].removed) || (e.to >= 0 && c.nodes[e.to as usize].removed) { state = "removed"; }
        else if e.vt >= 0 && e.vt < c.as_of { state = "expired"; }
        else if e.vf >= 0 && e.vf > c.as_of { state = "pending"; }
        let mut usage = "unobserved";
        if let Some(lu) = shown(&e.s, "lastUsed") {
            if is_str(Some(lu), "never") { usage = "never"; } else { let t = parse_time(lu); if t >= 0 { usage = if (c.as_of - t) as f64 > c.dormant { "dormant" } else { "used" }; } }
        }
        c.edges[k].state = state; c.edges[k].usage = usage;
    }

    c.out = vec![vec![]; c.nodes.len()]; c.inc = vec![vec![]; c.nodes.len()];
    for ei in 0..c.edges.len() {
        let e = &c.edges[ei];
        if e.state != "active" { continue; }
        if e.from < 0 && e.kind == "grants" && e.effect != "allow" { c.guards.push(ei); }
        if e.from >= 0 { c.out[e.from as usize].push(ei); } else { c.from_realm.entry(e.from_realm.clone()).or_default().push(ei); }
        if e.to >= 0 { c.inc[e.to as usize].push(ei); }
    }
    for ei in 0..c.edges.len() {
        let e = &c.edges[ei];
        if e.state != "active" || e.from < 0 || (e.kind != "issuesFor" && e.kind != "federates" && e.kind != "provisions") { continue; }
        let src = c.nodes[e.from as usize].id.clone();
        let prov = e.kind == "provisions";
        let hits: Vec<usize> = (0..c.nodes.len()).filter(|&k| {
            let n = &c.nodes[k];
            if e.to >= 0 { k == e.to as usize && n.kind != "authority" } else { c.in_realm(k, &e.to_realm) && (n.principal || (prov && n.kind == "group")) && n.kind != "anonymous" }
        }).collect();
        for k in hits { let list = if prov { &mut c.nodes[k].provisioned_by } else { &mut c.nodes[k].federated_by }; if !hass(list, &src) { list.push(src.clone()); } }
    }
    c
}

/// Reconcile the claims on one subject: latest per feed, shown value by authority, status, corroboration.
fn resolve(c: &Ctx, s: &Subject) -> Vec<Attr> {
    let mut names: Vec<&str> = vec![];
    for cl in &s.claims { if !names.contains(&cl.attribute.as_str()) { names.push(&cl.attribute); } }
    for a in &s.adj { if !names.contains(&a.attribute.as_str()) { names.push(&a.attribute); } }
    let mut out = vec![];
    for name in names {
        let mut latest: Vec<&Claim> = vec![];
        for cl in &s.claims {
            if cl.attribute != name { continue; }
            match latest.iter().rposition(|x| x.feed == cl.feed) { None => latest.push(cl), Some(at) => if cl.time >= latest[at].time { latest[at] = cl; } }
        }
        latest.sort_by_key(|x| x.feed);
        let mut adj: Option<&Adj> = None;
        for a in &s.adj { if a.attribute == name && adj.map_or(true, |b| a.time >= b.time) { adj = Some(a); } }
        let order = authority(name);
        let (mut best, mut best_rank): (Option<&Claim>, usize) = (None, 99);
        for cl in &latest {
            let rank = order.iter().position(|x| *x == c.feeds[cl.feed].class).unwrap_or(50);
            if best.is_none() || rank < best_rank || (rank == best_rank && cl.time > best.unwrap().time) { best = Some(cl); best_rank = rank; }
        }
        let value: &J = match adj { Some(a) => &a.value, None => &best.unwrap().value };
        let mut status = "single";
        if adj.is_some() { status = "adjudicated"; } else if latest.len() > 1 { status = "agreed"; for k in 1..latest.len() { if !same(&latest[k].value, &latest[0].value) { status = "conflict"; } } }
        let asserting: Vec<usize> = latest.iter().filter(|x| same(&x.value, value)).map(|x| x.feed).collect();
        let mut parent: Vec<usize> = (0..asserting.len()).collect();
        fn find(parent: &[usize], mut a: usize) -> usize { while parent[a] != a { a = parent[a]; } a }
        for a in 0..asserting.len() { for b in (a + 1)..asserting.len() {
            let (fa, fb) = (&c.feeds[asserting[a]], &c.feeds[asserting[b]]);
            let linked = (!fa.mechanism.is_empty() && fa.mechanism == fb.mechanism) || fa.root_ix.iter().any(|k| fb.root_ix.contains(k));
            if linked { let (ra, rb) = (find(&parent, a), find(&parent, b)); if ra != rb { let (hi, lo) = if rb < ra { (ra, rb) } else { (rb, ra) }; parent[hi] = lo; } }
        } }
        let groups = (0..asserting.len()).filter(|&k| find(&parent, k) == k).count();
        let stale = |x: &Claim| -> bool { let r = c.feeds[x.feed].refresh; r > 0.0 && (c.as_of - x.time) as f64 > r };
        out.push(Attr { name: name.to_string(), value: value.clone(), status, corroboration: groups, stale: adj.is_none() && best.map_or(false, |b| stale(b)),
            by: if adj.is_some() { String::new() } else { c.feeds[best.unwrap().feed].id.clone() }, author: adj.map_or(String::new(), |a| a.author.clone()), decided_at: adj.map_or(String::new(), |a| a.decided_at.clone()), note: adj.map_or(String::new(), |a| a.note.clone()),
            claims: latest.iter().map(|x| ClaimOut { feed: c.feeds[x.feed].id.clone(), value: x.value.clone(), observed_at: x.observed_at.clone(), age: c.as_of - x.time, stale: stale(x), method: x.method.clone(), evidence: x.evidence.clone() }).collect() });
    }
    out
}

/* ------------------------------------------------------------------- search */

type Steps = Vec<(usize, usize)>;
#[derive(Clone)]
struct Ent { actor: i64, steps: Steps, depth: usize, done: bool, seq: usize }
struct Found { seen: Vec<Option<Ent>>, actor: Vec<Option<Ent>>, bits: Vec<Option<[Option<Ent>; 6]>>, acc_mask: Vec<u8>, acc_free: Vec<Vec<String>>, seq: usize }
impl Found {
    fn touch(&mut self, t: usize, a: i64, steps: &Steps, depth: usize) {
        if self.seen[t].as_ref().map_or(true, |e| depth < e.depth) { self.seen[t] = Some(Ent { actor: a, steps: steps.clone(), depth, done: false, seq: 0 }); }
    }
    fn set_bit(&mut self, t: usize, b: usize, a: i64, steps: &Steps, depth: usize) {
        self.touch(t, a, steps, depth); self.acc_mask[t] |= 1 << b;
        let row = self.bits[t].get_or_insert_with(|| [None, None, None, None, None, None]);
        if row[b].as_ref().map_or(true, |e| depth < e.depth) { row[b] = Some(Ent { actor: a, steps: steps.clone(), depth, done: false, seq: 0 }); }
    }
    fn add_actor(&mut self, t: usize, a: i64, steps: &Steps, depth: usize) {
        self.touch(t, a, steps, depth);
        if self.actor[t].as_ref().map_or(true, |e| !e.done && depth < e.depth) { self.actor[t] = Some(Ent { actor: a, steps: steps.clone(), depth, done: false, seq: self.seq }); self.seq += 1; }
    }
    fn add_free(&mut self, t: usize, list: &[String]) { for f in list { if !hass(&self.acc_free[t], f) { self.acc_free[t].push(f.clone()); } } }
}
#[derive(Default)]
struct Rec { allow: u8, allow_free: Vec<String>, deny: u8, deny_free: Vec<String>, limit: u8, limit_free: Vec<String>, limited: bool, grants: Vec<(usize, Steps, u8, Vec<String>)> }
struct Sub { node: i64, key: String, steps: Steps }
fn plus(steps: &Steps, edge: usize, node: usize) -> Steps { let mut s = steps.clone(); s.push((edge, node)); s }
fn pick<'a>(r: &'a Rec, eff: u8, eff_free: &[String], need: u8) -> Option<&'a (usize, Steps, u8, Vec<String>)> {
    for g in &r.grants {
        if g.2 & eff & need != 0 { return Some(g); }
        if need == A_ALL && g.3.iter().any(|f| hass(eff_free, f)) { return Some(g); }
    }
    None
}

fn search(c: &Ctx, start: usize, attainable: bool, blocked: &dyn Fn(&Edge) -> bool) -> Found {
    let n = c.nodes.len();
    let mut f = Found { seen: vec![None; n], actor: vec![None; n], bits: vec![None; n], acc_mask: vec![0; n], acc_free: vec![vec![]; n], seq: 0 };
    let usable = |ei: usize| -> bool { !blocked(&c.edges[ei]) };
    let empty: Vec<usize> = vec![];
    f.add_actor(start, -1, &vec![], 0);
    loop {
        let mut a_ix: Option<usize> = None;
        for i in 0..n {
            if let Some(e) = &f.actor[i] { if !e.done { let better = match a_ix { None => true, Some(b) => { let be = f.actor[b].as_ref().unwrap(); e.depth < be.depth || (e.depth == be.depth && e.seq < be.seq) } }; if better { a_ix = Some(i); } } }
        }
        let a = match a_ix { Some(a) => a, None => break };
        f.actor[a].as_mut().unwrap().done = true;
        let d = f.actor[a].as_ref().unwrap().depth;
        let ai = a as i64;
        let mut ruled = vec![false; n];
        /* 1. who the actor counts as */
        let mut subjects: Vec<Sub> = vec![Sub { node: ai, key: c.nodes[a].id.clone(), steps: vec![] }];
        let mut in_subj = vec![false; n]; in_subj[a] = true;
        let mut s = 0;
        while s < subjects.len() {
            let (cur_node, cur_steps) = (subjects[s].node as usize, subjects[s].steps.clone());
            for &ei in &c.out[cur_node] {
                let e = &c.edges[ei];
                let to = e.to as usize;
                if e.kind != "memberOf" || !usable(ei) || in_subj[to] || c.nodes[to].kind != "group" { continue; }
                in_subj[to] = true;
                let gs = plus(&cur_steps, ei, to);
                f.touch(to, ai, &gs, d + gs.len());
                subjects.push(Sub { node: e.to, key: c.nodes[to].id.clone(), steps: gs });
            }
            s += 1;
        }
        let (mut realm, mut guard) = (c.nodes[a].realm.clone(), 0);
        while !realm.is_empty() && guard < 64 { guard += 1; subjects.push(Sub { node: -1, key: realm.clone(), steps: vec![] }); realm = c.realms[c.realm_ix[&realm]].parent.clone(); }
        let edges_of = |sub: &Sub| -> &Vec<usize> { if sub.node >= 0 { &c.out[sub.node as usize] } else { c.from_realm.get(&sub.key).unwrap_or(&empty) } };
        /* 2. roles it may assume */
        for sub in &subjects {
            for &ei in edges_of(sub) {
                let e = &c.edges[ei];
                if e.kind != "assumes" || !usable(ei) { continue; }
                let rs = plus(&sub.steps, ei, e.to as usize); f.add_actor(e.to as usize, ai, &rs, d + rs.len());
            }
        }
        /* 3. credentials it holds */
        for &ei in &c.out[a] {
            let e = &c.edges[ei];
            if e.kind != "holds" || !usable(ei) { continue; }
            let st = vec![(ei, e.to as usize)];
            f.set_bit(e.to as usize, 4, ai, &st, d + 1);
            follow(c, &mut f, blocked, ai, d, e.to as usize, "authenticatesAs", &st);
        }
        /* 4. grants */
        let mut t_rec: Vec<Option<Rec>> = (0..n).map(|_| None).collect();
        let mut order: Vec<usize> = vec![];
        let mut has_limit = false;
        let mut chain: Vec<&str> = vec![];
        let apply = |e: &Edge, ei: usize, steps: &Steps, only_realm: &str, t_rec: &mut Vec<Option<Rec>>, order: &mut Vec<usize>| {
            let mut targets = vec![e.to as usize];
            if e.inherit { let mut q = 0; while q < targets.len() { for &k in &c.out[targets[q]] { let ce = &c.edges[k]; if ce.kind == "contains" && !targets.contains(&(ce.to as usize)) { targets.push(ce.to as usize); } } q += 1; } }
            for &t in &targets {
                if !only_realm.is_empty() && !c.in_realm(t, only_realm) { continue; }
                if t_rec[t].is_none() { t_rec[t] = Some(Rec::default()); order.push(t); }
                let rec = t_rec[t].as_mut().unwrap();
                if e.effect == "allow" { rec.allow |= e.mask; rec.grants.push((ei, steps.clone(), e.mask, e.free.clone())); for w in &e.free { if !hass(&rec.allow_free, w) { rec.allow_free.push(w.clone()); } } }
                else if e.effect == "deny" { rec.deny |= e.mask; rec.deny_free.extend(e.free.iter().cloned()); }
                else { rec.limit |= e.mask; if !only_realm.is_empty() { rec.limited = true; } rec.limit_free.extend(e.free.iter().cloned()); }
            }
        };
        for sub in &subjects {
            if sub.node < 0 { chain.push(&sub.key); }
            for &ei in edges_of(sub) {
                let e = &c.edges[ei];
                if e.kind != "grants" { continue; }
                if if e.effect == "allow" { !usable(ei) } else { !e.kinds.is_empty() } { continue; }
                if e.effect == "limit" { has_limit = true; }
                apply(e, ei, &sub.steps, "", &mut t_rec, &mut order);
            }
        }
        for &gi in &c.guards { let e = &c.edges[gi]; if !chain.contains(&e.from_realm.as_str()) && e.kinds.is_empty() { apply(e, gi, &vec![], &e.from_realm, &mut t_rec, &mut order); } }
        for &tt in &order {
            let r = t_rec[tt].as_ref().unwrap();
            if r.grants.is_empty() { continue; }
            let mut eff = r.allow & !r.deny;
            let (deny_all, limit_all, lim) = (r.deny & A_ADMIN != 0, r.limit & A_ADMIN != 0, has_limit || r.limited);
            if r.allow & r.deny != 0 { eff &= !A_ADMIN; }
            if lim && !limit_all { if eff & !r.limit != 0 { eff &= !A_ADMIN; } eff &= r.limit; }
            let eff_free: Vec<String> = r.allow_free.iter().filter(|fr| !deny_all && !hass(&r.deny_free, fr) && (!lim || limit_all || hass(&r.limit_free, fr))).cloned().collect();
            if eff == 0 && eff_free.is_empty() { continue; }
            let g0 = pick(r, eff, &eff_free, A_ALL).unwrap();
            let st = plus(&g0.1, g0.0, tt);
            f.touch(tt, ai, &st, d + st.len()); f.add_free(tt, &eff_free);
            for b in 0..6 { if eff & (1 << b) != 0 { let gb = pick(r, eff, &eff_free, 1 << b).unwrap(); let sb = plus(&gb.1, gb.0, tt); f.set_bit(tt, b, ai, &sb, d + sb.len()); } }
            if !attainable { continue; }
            let kind = c.nodes[tt].kind.as_str();
            let takeover = if kind == "group" { A_WRITE | A_ADMIN } else if kind == "role" || has(&PRINCIPALS, kind) { A_USE | A_WRITE | A_ADMIN } else { 0 };
            if takeover != 0 { if let Some(g) = pick(r, eff, &eff_free, takeover) { let s1 = plus(&g.1, g.0, tt); f.add_actor(tt, ai, &s1, d + s1.len()); } }
            if kind == "credential" { if let Some(g) = pick(r, eff, &eff_free, A_READ | A_USE | A_ADMIN) { follow(c, &mut f, blocked, ai, d, tt, "authenticatesAs", &plus(&g.1, g.0, tt)); } }
            if kind == "resource" || kind == "authority" { if let Some(g) = pick(r, eff, &eff_free, A_READ | A_ADMIN) {
                let base = plus(&g.1, g.0, tt);
                for &ei in &c.out[tt] {
                    let e = &c.edges[ei];
                    if e.kind != "stores" || !usable(ei) { continue; }
                    let cs = plus(&base, ei, e.to as usize); f.set_bit(e.to as usize, 0, ai, &cs, d + cs.len());
                    follow(c, &mut f, blocked, ai, d, e.to as usize, "authenticatesAs", &cs);
                }
            } }
            if kind == "resource" { if let Some(g) = pick(r, eff, &eff_free, A_EXEC | A_WRITE | A_ADMIN) { follow(c, &mut f, blocked, ai, d, tt, "runsAs", &plus(&g.1, g.0, tt)); } }
            if kind == "authority" { if let Some(g) = pick(r, eff, &eff_free, A_WRITE | A_ADMIN) { rule(c, &mut f, blocked, ai, d, &mut ruled, tt, &plus(&g.1, g.0, tt)); } }
        }
        /* 5. what the actor itself provisions or vouches for */
        if attainable { rule(c, &mut f, blocked, ai, d, &mut ruled, a, &vec![]); }
    }
    f
}
fn follow(c: &Ctx, f: &mut Found, blocked: &dyn Fn(&Edge) -> bool, a: i64, d: usize, from_node: usize, edge_kind: &str, steps: &Steps) {
    for &fi in &c.out[from_node] {
        let fe = &c.edges[fi];
        if fe.kind != edge_kind || blocked(fe) { continue; }
        let ns = plus(steps, fi, fe.to as usize); f.add_actor(fe.to as usize, a, &ns, d + ns.len());
    }
}
/// Controlling x (an authority, or a provisioning identity): everything it issues, federates to, or provisions.
#[allow(clippy::too_many_arguments)]
fn rule(c: &Ctx, f: &mut Found, blocked: &dyn Fn(&Edge) -> bool, a: i64, d: usize, ruled: &mut Vec<bool>, x: usize, steps: &Steps) {
    if ruled[x] { return; }
    ruled[x] = true;
    for &fi in &c.out[x] {
        let fe = &c.edges[fi];
        if blocked(fe) { continue; }
        if fe.kind == "issuesFor" && c.nodes[x].kind == "authority" { let ns = plus(steps, fi, fe.to as usize); f.add_actor(fe.to as usize, a, &ns, d + ns.len()); }
        if fe.kind != "federates" && fe.kind != "provisions" { continue; }
        if fe.to >= 0 {
            let to = fe.to as usize;
            let ns = plus(steps, fi, to);
            let k = c.nodes[to].kind.as_str();
            if k == "authority" { f.touch(to, a, &ns, d + ns.len()); rule(c, f, blocked, a, d, ruled, to, &ns); }
            else if k == "group" || k == "role" || c.nodes[to].principal { f.add_actor(to, a, &ns, d + ns.len()); }
        } else {
            for m in 0..c.nodes.len() {
                let mn = &c.nodes[m];
                if !c.in_realm(m, &fe.to_realm) || m as i64 == a { continue; }
                if if fe.kind == "federates" { mn.principal && mn.kind != "anonymous" } else { mn.kind == "group" } { let ns = plus(steps, fi, m); f.add_actor(m, a, &ns, d + ns.len()); }
            }
        }
    }
}

fn strict_block(e: &Edge) -> bool { !e.kinds.is_empty() }
fn best(res: &Found, t: usize) -> Option<&Ent> {
    if let Some(e) = &res.actor[t] { return Some(e); }
    if let Some(row) = &res.bits[t] { for b in (0..6).rev() { if let Some(e) = &row[b] { return Some(e); } } }
    res.seen[t].as_ref()
}
fn raw_steps(res: &Found, ent: &Ent) -> Steps {
    let mut out: Steps = vec![];
    let (mut cur, mut guard) = (Some(ent), 0);
    while let Some(e) = cur { if guard >= 4096 { break; } guard += 1; for s in e.steps.iter().rev() { out.push(*s); } cur = if e.actor >= 0 { res.actor[e.actor as usize].as_ref() } else { None }; }
    out.reverse();
    out
}
fn path_of(c: &Ctx, res: &Found, ent: &Ent) -> J { J::Arr(raw_steps(res, ent).iter().map(|s| obj(vec![("edge", js(&c.edges[s.0].id)), ("node", js(&c.nodes[s.1].id))])).collect()) }
fn cmp16(a: &String, b: &String) -> std::cmp::Ordering { a.encode_utf16().cmp(b.encode_utf16()) }
fn mask_actions(m: u8) -> Vec<String> { (0..6).filter(|i| m & (1 << i) != 0).map(|i| ACTIONS[i].to_string()).collect() }
fn actions_of(res: &Found, t: usize) -> Vec<String> { let mut out = mask_actions(res.acc_mask[t]); let mut free = res.acc_free[t].clone(); free.sort_by(cmp16); out.extend(free); out }
fn has_action(res: &Found, t: usize, action: &str) -> bool {
    if action == "*" || action == "admin" { return res.acc_mask[t] & A_ADMIN != 0; }
    match ACTIONS.iter().position(|x| *x == action) { Some(k) => res.acc_mask[t] & (1 << k) != 0, None => res.acc_mask[t] & A_ADMIN != 0 || hass(&res.acc_free[t], action) }
}
struct Passes { main: Found, strict: Found, ent: Option<Found> }
impl Passes { fn ent(&self) -> &Found { self.ent.as_ref().unwrap_or(&self.main) } }
fn passes(c: &Ctx, start: usize, attainable: bool, block: &[String]) -> Passes {
    let loose = |e: &Edge| -> bool { e.kinds.iter().any(|k| hass(block, k)) };
    Passes { main: search(c, start, attainable, &loose), strict: search(c, start, attainable, &strict_block), ent: if attainable { Some(search(c, start, false, &loose)) } else { None } }
}
struct Entry { id: String, depth: usize, conditional: bool, entitled: bool, path_edges: Vec<usize>, json: Vec<(&'static str, J)> }
fn entry(c: &Ctx, p: &Passes, t: usize) -> Entry {
    let unconditional = p.strict.seen[t].is_some();
    let res = if unconditional { &p.strict } else { &p.main };
    let ent = best(res, t).unwrap();
    let entitled = p.ent().seen[t].is_some();
    Entry { id: c.nodes[t].id.clone(), depth: ent.depth, conditional: !unconditional, entitled, path_edges: raw_steps(res, ent).iter().map(|s| s.0).collect(),
        json: vec![("depth", jn(ent.depth as f64)), ("actions", jarr(&actions_of(&p.main, t))), ("entitledActions", jarr(&if entitled { actions_of(p.ent(), t) } else { vec![] })),
            ("becomes", jb(p.main.actor[t].is_some())), ("conditional", jb(!unconditional)), ("entitled", jb(entitled)), ("path", path_of(c, res, ent))] }
}
fn entry_json(id: &str, e: Entry) -> J { let mut v = vec![("id", js(id))]; v.extend(e.json); obj(v) }
fn block_list(v: &J) -> Vec<String> { v.arr().iter().filter_map(|x| x.as_str()).map(|x| x.to_string()).collect() }
fn mode_of(v: &J) -> bool { v.as_str() != Some("entitled") }

fn reach(ds: &J, from: &J, mode: &J, block: &J) -> J {
    let c = prepare(ds);
    let attainable = mode_of(mode);
    let head = |found: bool, nodes: Vec<J>, edges: Vec<J>, s: [usize; 5]| obj(vec![("version", js(VERSION)), ("from", js(from.text())), ("mode", js(if attainable { "attainable" } else { "entitled" })), ("found", jb(found)), ("nodes", J::Arr(nodes)), ("edges", J::Arr(edges)),
        ("summary", obj(vec![("nodes", jn(s[0] as f64)), ("resources", jn(s[1] as f64)), ("crown", jn(s[2] as f64)), ("conditional", jn(s[3] as f64)), ("beyondEntitlement", jn(s[4] as f64))]))]);
    let s = match if c.ok { c.node_of(from) } else { None } { Some(s) => s, None => return head(false, vec![], vec![], [0; 5]) };
    let p = passes(&c, s, attainable, &block_list(block));
    let mut used = vec![false; c.edges.len()];
    let mut sum = [0usize; 5];
    let mut list: Vec<(usize, usize, J)> = vec![];
    for t in 0..c.nodes.len() {
        if t == s || p.main.seen[t].is_none() { continue; }
        let en = entry(&c, &p, t);
        for &e in &en.path_edges { used[e] = true; }
        sum[0] += 1; if c.nodes[t].kind == "resource" { sum[1] += 1; } if c.nodes[t].crown { sum[2] += 1; } if en.conditional { sum[3] += 1; } if !en.entitled { sum[4] += 1; }
        let (depth, id) = (en.depth, en.id.clone());
        list.push((depth, t, entry_json(&id, en)));
    }
    list.sort_by(|a, b| a.0.cmp(&b.0).then(a.1.cmp(&b.1)));
    head(true, list.into_iter().map(|x| x.2).collect(), (0..c.edges.len()).filter(|&e| used[e]).map(|e| js(&c.edges[e].id)).collect(), sum)
}

fn who(ds: &J, to: &J, action: &J, mode: &J, block: &J) -> J {
    let c = prepare(ds);
    let attainable = mode_of(mode);
    let act = action.text();
    let head = |found: bool, principals: Vec<J>, edges: Vec<J>| obj(vec![("version", js(VERSION)), ("to", js(to.text())), ("action", js(act)), ("mode", js(if attainable { "attainable" } else { "entitled" })), ("found", jb(found)), ("principals", J::Arr(principals)), ("edges", J::Arr(edges))]);
    let t = match if c.ok { c.node_of(to) } else { None } { Some(t) => t, None => return head(false, vec![], vec![]) };
    let bl = block_list(block);
    let mut used = vec![false; c.edges.len()];
    let mut list: Vec<(usize, usize, J)> = vec![];
    for s in 0..c.nodes.len() {
        let n = &c.nodes[s];
        if !n.principal || n.removed || s == t { continue; }
        let p = passes(&c, s, attainable, &bl);
        if p.main.seen[t].is_none() { continue; }
        if !act.is_empty() && !has_action(&p.main, t, act) && p.main.actor[t].is_none() { continue; }
        let en = entry(&c, &p, t);
        for &e in &en.path_edges { used[e] = true; }
        list.push((en.depth, s, entry_json(&n.id, en)));
    }
    list.sort_by(|a, b| a.0.cmp(&b.0).then(a.1.cmp(&b.1)));
    head(true, list.into_iter().map(|x| x.2).collect(), (0..c.edges.len()).filter(|&e| used[e]).map(|e| js(&c.edges[e].id)).collect())
}

fn matrix(ds: &J, mode: &J, block: &J) -> J {
    let c = prepare(ds);
    let attainable = mode_of(mode);
    let bl = block_list(block);
    let (mut columns, mut rows): (Vec<J>, Vec<J>) = (vec![], vec![]);
    if c.ok {
        let cols: Vec<usize> = (0..c.nodes.len()).filter(|&i| (c.nodes[i].kind == "resource" || c.nodes[i].kind == "authority") && !c.nodes[i].removed).collect();
        columns = cols.iter().map(|&i| js(&c.nodes[i].id)).collect();
        for s in 0..c.nodes.len() {
            let n = &c.nodes[s];
            if !n.principal || n.removed { continue; }
            let p = passes(&c, s, attainable, &bl);
            let cells: Vec<J> = cols.iter().filter(|&&t| p.main.seen[t].is_some()).map(|&t| {
                let entitled = p.ent().seen[t].is_some();
                obj(vec![("to", js(&c.nodes[t].id)), ("actions", jarr(&actions_of(&p.main, t))), ("entitledActions", jarr(&if entitled { actions_of(p.ent(), t) } else { vec![] })), ("conditional", jb(p.strict.seen[t].is_none())), ("entitled", jb(entitled))])
            }).collect();
            rows.push(obj(vec![("id", js(&n.id)), ("cells", J::Arr(cells))]));
        }
    }
    obj(vec![("version", js(VERSION)), ("mode", js(if attainable { "attainable" } else { "entitled" })), ("columns", J::Arr(columns)), ("rows", J::Arr(rows))])
}

/* ------------------------------------------------------------------ analyze */

fn attrs_out(s: &Subject) -> J {
    J::Arr(s.attrs.iter().map(|a| {
        let claims: Vec<J> = a.claims.iter().map(|x| {
            let mut o = vec![("feed", js(&x.feed)), ("value", x.value.clone()), ("observedAt", js(&x.observed_at)), ("ageSeconds", jn(x.age as f64)), ("stale", jb(x.stale))];
            if !x.method.is_empty() { o.push(("method", js(&x.method))); }
            if let Some(ev) = &x.evidence { o.push(("evidence", obj(vec![("ref", js(&ev[0])), ("locator", js(&ev[1])), ("digest", js(&ev[2])), ("collectedAt", js(&ev[3]))]))); }
            obj(o)
        }).collect();
        let mut o = vec![("name", js(&a.name)), ("value", a.value.clone()), ("status", js(a.status)), ("corroboration", jn(a.corroboration as f64)), ("stale", jb(a.stale)), ("by", js(&a.by)), ("claims", J::Arr(claims))];
        if a.status == "adjudicated" { o.push(("author", js(&a.author))); o.push(("decidedAt", js(&a.decided_at))); o.push(("note", js(&a.note))); }
        obj(o)
    }).collect())
}
fn sources_of(s: &Subject) -> Vec<usize> { let mut ix: Vec<usize> = vec![]; for cl in &s.claims { if !ix.contains(&cl.feed) { ix.push(cl.feed); } } ix.sort(); ix }
fn flags(c: &Ctx, s: &Subject) -> (J, bool, bool) {
    let ix = sources_of(s);
    (J::Arr(ix.iter().map(|&k| js(&c.feeds[k].id)).collect()), ix.iter().any(|&k| c.feeds[k].class == "declaredRecord"), ix.iter().any(|&k| c.feeds[k].observer))
}
struct Finding { subject: String, nodes: Vec<String>, edges: Vec<String>, path: J, detail: J }

fn analyze(ds: &J) -> J {
    let c = prepare(ds);
    let problems = J::Arr(c.problems.iter().map(|p| obj(vec![("level", js(&p[0])), ("path", js(&p[1])), ("message", js(&p[2]))])).collect());
    let zero = || jn(0.0);
    if !c.ok {
        return obj(vec![("version", js(VERSION)), ("asOf", js(&c.as_of_text)), ("problems", problems), ("feeds", J::Arr(vec![])), ("realms", J::Arr(vec![])), ("nodes", J::Arr(vec![])), ("edges", J::Arr(vec![])), ("findings", J::Arr(vec![])), ("chokepoints", J::Arr(vec![])),
            ("summary", obj(vec![("nodes", zero()), ("principals", zero()), ("resources", zero()), ("crown", zero()), ("edges", zero()), ("activeEdges", zero()), ("conditionalEdges", zero()), ("findings", zero()), ("high", zero()), ("medium", zero()), ("low", zero())]))]);
    }
    let feeds: Vec<J> = c.feeds.iter().map(|f| obj(vec![("id", js(&f.id)), ("name", js(&f.name)), ("class", js(&f.class)), ("derivation", js(f.derivation)), ("mechanism", js(&f.mechanism)), ("refreshSeconds", jn(f.refresh)), ("collector", js(&f.collector)), ("version", js(&f.version)),
        ("roots", J::Arr(f.root_ix.iter().map(|&k| js(&c.feeds[k].id)).collect())), ("observer", jb(f.observer))])).collect();
    let realms: Vec<J> = c.realms.iter().map(|r| obj(vec![("id", js(&r.id)), ("name", js(&r.name)), ("kind", js(&r.kind)), ("parent", js(&r.parent)), ("depth", jn(r.depth as f64))])).collect();
    let root_realm = |n: &Node| -> String { let (mut r, mut g) = (n.realm.clone(), 0); while !r.is_empty() && !c.realms[c.realm_ix[&r]].parent.is_empty() && g < 64 { g += 1; r = c.realms[c.realm_ix[&r]].parent.clone(); } r };
    let (mut s_nodes, mut s_princ, mut s_res, mut s_crown, mut s_edges, mut s_active, mut s_cond) = (0, 0, 0, 0, 0, 0, 0);
    let mut nodes_out: Vec<J> = vec![];
    for (i, n) in c.nodes.iter().enumerate() {
        let (sources, declared, observed) = flags(&c, &n.s);
        let owners: Vec<J> = c.inc[i].iter().filter(|&&ei| c.edges[ei].kind == "owns" && c.edges[ei].from >= 0).map(|&ei| js(&c.nodes[c.edges[ei].from as usize].id)).collect();
        nodes_out.push(obj(vec![("id", js(&n.id)), ("kind", js(&n.kind)), ("category", js(category_of(&n.kind))), ("name", js(&n.name)), ("realm", js(&n.realm)), ("type", js(&n.typ)), ("form", js(&n.form)), ("crown", jb(n.crown)), ("ref", js(&n.refr)), ("removed", jb(n.removed)),
            ("federatedBy", jarr(&n.federated_by)), ("provisionedBy", jarr(&n.provisioned_by)), ("owners", J::Arr(owners)), ("sources", sources), ("declared", jb(declared)), ("observed", jb(observed)), ("attributes", attrs_out(&n.s))]));
        s_nodes += 1; if n.principal { s_princ += 1; } if n.kind == "resource" { s_res += 1; } if n.crown { s_crown += 1; }
    }
    let end_id = |ix: i64, realm: &String| -> String { if ix >= 0 { c.nodes[ix as usize].id.clone() } else { realm.clone() } };
    let mut edges_out: Vec<J> = vec![];
    for e in &c.edges {
        let (sources, declared, observed) = flags(&c, &e.s);
        let cross = e.from >= 0 && e.to >= 0 && root_realm(&c.nodes[e.from as usize]) != root_realm(&c.nodes[e.to as usize]);
        let conds: Vec<J> = e.conditions.iter().map(|k| obj(vec![("kind", js(&k.kind)), ("key", js(&k.key)), ("op", js(&k.op)), ("value", k.value.clone())])).collect();
        edges_out.push(obj(vec![("id", js(&e.id)), ("kind", js(&e.kind)), ("from", js(&end_id(e.from, &e.from_realm))), ("to", js(&end_id(e.to, &e.to_realm))), ("protocol", js(&e.protocol)), ("actions", jarr(&e.actions)), ("resolved", jarr(&e.resolved)),
            ("scheme", js(&e.scheme)), ("permissions", jarr(&e.permissions)), ("sets", jarr(&e.sets)), ("hazards", jarr(&e.hazards)), ("unmapped", jarr(&e.unmapped)), ("effect", js(&e.effect)), ("inherit", jb(e.inherit)),
            ("conditions", J::Arr(conds)), ("conditionKinds", jarr(&e.kinds)), ("assignment", js(&e.assignment)), ("mode", js(&e.mode)), ("basis", js(&e.basis)), ("validFrom", js(&e.valid_from)), ("validTo", js(&e.valid_to)), ("state", js(e.state)), ("usage", js(e.usage)),
            ("crossRealm", jb(cross)), ("sources", sources), ("declared", jb(declared)), ("observed", jb(observed)), ("attributes", attrs_out(&e.s))]));
        s_edges += 1; if e.state == "active" { s_active += 1; if !e.kinds.is_empty() { s_cond += 1; } }
    }

    /* one set of searches per principal */
    let none: Vec<String> = vec![];
    let loose = |e: &Edge| -> bool { e.kinds.iter().any(|k| hass(&none, k)) };
    struct P { s: usize, ent_l: Found, ent_s: Found, att_l: Found }
    let ps: Vec<P> = (0..c.nodes.len()).filter(|&s| c.nodes[s].principal && !c.nodes[s].removed).map(|s| P { s, ent_l: search(&c, s, false, &loose), ent_s: search(&c, s, false, &strict_block), att_l: search(&c, s, true, &loose) }).collect();
    let mut found: Vec<Vec<Finding>> = FINDINGS.iter().map(|_| vec![]).collect();
    let slot = |kind: &str| FINDINGS.iter().position(|f| f[0] == kind).unwrap();
    let nid = |i: usize| c.nodes[i].id.clone();
    let harmful = |m: u8| m & (A_WRITE | 8 | A_ADMIN) != 0;
    let empty_path = || J::Arr(vec![]);
    let mut edge_count = vec![0usize; c.edges.len()];
    let concat = |a: J, b: J| -> J { let mut v = a.arr().to_vec(); v.extend(b.arr().iter().cloned()); J::Arr(v) };

    for p in &ps {
        let n = &c.nodes[p.s];
        for t in 0..c.nodes.len() {
            if t == p.s { continue; }
            let tn = &c.nodes[t];
            if n.kind == "anonymous" && tn.kind == "resource" && p.ent_l.seen[t].is_some() { found[slot("publicAccess")].push(Finding { subject: tn.id.clone(), nodes: vec![n.id.clone(), tn.id.clone()], edges: vec![], path: path_of(&c, &p.ent_l, best(&p.ent_l, t).unwrap()), detail: obj(vec![("actions", jarr(&actions_of(&p.ent_l, t)))]) }); }
            if n.kind == "external" && tn.kind == "resource" && p.ent_l.seen[t].is_some() && (tn.crown || harmful(p.ent_l.acc_mask[t])) { found[slot("externalAccess")].push(Finding { subject: tn.id.clone(), nodes: vec![n.id.clone(), tn.id.clone()], edges: vec![], path: path_of(&c, &p.ent_l, best(&p.ent_l, t).unwrap()), detail: obj(vec![("actions", jarr(&actions_of(&p.ent_l, t)))]) }); }
            if tn.crown && p.att_l.seen[t].is_some() {
                let gained = p.att_l.acc_mask[t] & A_HARM & !p.ent_l.acc_mask[t];
                let takes = p.att_l.actor[t].is_some() && p.ent_l.actor[t].is_none();
                let mut route: Option<&Ent> = None;
                if takes { route = p.att_l.actor[t].as_ref(); } else if gained != 0 { for hb in (0..6).rev() { if route.is_none() && gained & (1 << hb) != 0 { route = p.att_l.bits[t].as_ref().and_then(|r| r[hb].as_ref()); } } }
                if let Some(r) = route {
                    found[slot("escalationPath")].push(Finding { subject: n.id.clone(), nodes: vec![n.id.clone(), tn.id.clone()], edges: vec![], path: path_of(&c, &p.att_l, r),
                        detail: obj(vec![("target", js(&tn.id)), ("hops", jn(r.depth as f64)), ("gained", jarr(&mask_actions(gained))), ("takesOver", jb(takes))]) });
                    let mut seen_edge = vec![false; c.edges.len()];
                    for st in raw_steps(&p.att_l, r) { if !seen_edge[st.0] { seen_edge[st.0] = true; edge_count[st.0] += 1; } }
                }
            }
            if n.kind == "human" && tn.crown && p.ent_s.seen[t].is_some() && p.ent_s.acc_mask[t] & A_ADMIN != 0 {
                let r = p.ent_s.bits[t].as_ref().and_then(|r| r[5].as_ref()).unwrap();
                found[slot("standingPrivilege")].push(Finding { subject: n.id.clone(), nodes: vec![n.id.clone(), tn.id.clone()], edges: vec![], path: path_of(&c, &p.ent_s, r), detail: obj(vec![("target", js(&tn.id))]) });
            }
        }
        for duty in &c.duties {
            let side = |list: &Vec<(usize, String)>| list.iter().find(|it| p.ent_l.seen[it.0].is_some() && has_action(&p.ent_l, it.0, &it.1)).map(|it| it.0);
            if let (Some(a), Some(b)) = (side(&duty.a), side(&duty.b)) { if n.kind != "anonymous" {
                found[slot("sodViolation")].push(Finding { subject: n.id.clone(), nodes: vec![n.id.clone(), nid(a), nid(b)], edges: vec![], path: concat(path_of(&c, &p.ent_l, best(&p.ent_l, a).unwrap()), path_of(&c, &p.ent_l, best(&p.ent_l, b).unwrap())),
                    detail: obj(vec![("duty", js(&duty.id)), ("name", js(&duty.name)), ("a", js(&nid(a))), ("b", js(&nid(b)))]) });
            } }
        }
        let mfa = shown(&n.s, "mfa");
        if (n.kind == "human" || n.kind == "external") && (matches!(mfa, Some(J::Bool(false))) || is_str(mfa, "none")) {
            let mut worst: Option<usize> = None;
            for t in 0..c.nodes.len() { if t != p.s && p.ent_l.seen[t].is_some() && (c.nodes[t].crown || p.ent_l.acc_mask[t] & A_ADMIN != 0) && worst.map_or(true, |w| c.nodes[t].crown && !c.nodes[w].crown) { worst = Some(t); } }
            if let Some(w) = worst { found[slot("weakAuthentication")].push(Finding { subject: n.id.clone(), nodes: vec![n.id.clone(), nid(w)], edges: vec![], path: path_of(&c, &p.ent_l, best(&p.ent_l, w).unwrap()), detail: obj(vec![("target", js(&nid(w)))]) }); }
        }
    }

    for e in &c.edges {
        if e.state != "active" { continue; }
        let (from, to) = (end_id(e.from, &e.from_realm), end_id(e.to, &e.to_realm));
        let mk = |detail: J| Finding { subject: e.id.clone(), nodes: vec![from.clone(), to.clone()], edges: vec![e.id.clone()], path: empty_path(), detail };
        if e.kind == "grants" && e.effect == "allow" {
            let kids = if e.to >= 0 { c.out[e.to as usize].iter().filter(|&&k| c.edges[k].kind == "contains").count() } else { 0 };
            if e.wild || (e.mask & A_ADMIN != 0 && e.inherit && kids > 0) { found[slot("broadGrant")].push(mk(obj(vec![("wildcard", jb(e.wild)), ("inherits", jb(e.inherit)), ("contained", jn(kids as f64))]))); }
            if !e.hazards.is_empty() { found[slot("hazardousPermission")].push(mk(obj(vec![("hazards", jarr(&e.hazards)), ("scheme", js(&e.scheme))]))); }
            if (e.usage == "dormant" || e.usage == "never") && harmful(e.mask) { found[slot("unusedPrivilege")].push(mk(obj(vec![("usage", js(e.usage)), ("lastUsed", js(&shown(&e.s, "lastUsed").map_or(String::from("undefined"), to_text)))]))); }
        }
        if let Some(rv) = shown(&e.s, "reviewedAt") { if e.kind == "memberOf" || e.kind == "assumes" || (e.kind == "grants" && e.effect == "allow") {
            let rt = parse_time(rv);
            if rt >= 0 && (c.as_of - rt) as f64 > c.review { found[slot("reviewOverdue")].push(mk(obj(vec![("reviewedAt", rv.clone()), ("days", jn(((c.as_of - rt) / 86400) as f64))]))); }
        } }
    }

    for (i, n) in c.nodes.iter().enumerate() {
        if n.removed { continue; }
        if n.kind == "credential" {
            let (mut holders, mut stores, mut store_edges): (Vec<String>, Vec<String>, Vec<String>) = (vec![], vec![], vec![]);
            for &ei in &c.inc[i] { let e = &c.edges[ei]; if e.kind == "holds" { let h = nid(e.from as usize); if !hass(&holders, &h) { holders.push(h); } } if e.kind == "stores" { stores.push(nid(e.from as usize)); store_edges.push(e.id.clone()); } }
            if !stores.is_empty() {
                let readers: Vec<String> = ps.iter().filter(|p| !hass(&holders, &c.nodes[p.s].id) && p.att_l.seen[i].is_some() && p.att_l.acc_mask[i] & (A_READ | A_ADMIN) != 0).map(|p| nid(p.s)).collect();
                if !readers.is_empty() { let mut nodes = vec![n.id.clone()]; nodes.extend(stores.iter().cloned()); found[slot("exposedCredential")].push(Finding { subject: n.id.clone(), nodes, edges: store_edges.clone(), path: empty_path(), detail: obj(vec![("readers", jn(readers.len() as f64)), ("first", js(&readers[0]))]) }); }
            }
            if holders.len() > 1 { let mut nodes = vec![n.id.clone()]; nodes.extend(holders.iter().cloned()); found[slot("sharedCredential")].push(Finding { subject: n.id.clone(), nodes, edges: vec![], path: empty_path(), detail: obj(vec![("holders", jn(holders.len() as f64))]) }); }
            let born = shown(&n.s, "rotatedAt").or_else(|| shown(&n.s, "createdAt"));
            if let Some(b) = born { let bt = parse_time(b); if bt >= 0 && (c.as_of - bt) as f64 > c.cred_max { found[slot("staleCredential")].push(Finding { subject: n.id.clone(), nodes: vec![n.id.clone()], edges: vec![], path: empty_path(), detail: obj(vec![("since", b.clone()), ("days", jn(((c.as_of - bt) / 86400) as f64))]) }); } }
        }
        let one = |detail: J| Finding { subject: n.id.clone(), nodes: vec![n.id.clone()], edges: vec![], path: empty_path(), detail };
        if n.principal && n.kind != "anonymous" {
            let (mut active, mut gone) = (false, false);
            if let Some(st) = n.s.attrs.iter().rev().find(|a| a.name == "status") { for cl in &st.claims { if is_str(Some(&cl.value), "active") || is_str(Some(&cl.value), "enabled") { active = true; } if is_str(Some(&cl.value), "terminated") || is_str(Some(&cl.value), "offboarded") { gone = true; } } }
            let live = c.out[i].iter().filter(|&&ei| c.edges[ei].kind != "owns").count();
            if active && gone && live > 0 { found[slot("lifecycleMismatch")].push(one(obj(vec![("access", jn(live as f64))]))); }
            if let Some(la) = shown(&n.s, "lastAuth") { if live > 0 { let lt = parse_time(la); if is_str(Some(la), "never") || (lt >= 0 && (c.as_of - lt) as f64 > c.dormant) { found[slot("dormantIdentity")].push(one(obj(vec![("lastAuth", js(&to_text(la))), ("access", jn(live as f64))]))); } } }
            let (fed, prov) = (shown(&n.s, "federation"), shown(&n.s, "provisioning"));
            let by_fed = is_str(fed, "local") && !n.federated_by.is_empty();
            if live > 0 && (by_fed || (is_str(prov, "manual") && !n.provisioned_by.is_empty())) {
                found[slot("localAccount")].push(one(obj(vec![("federation", js(&fed.map_or(String::new(), to_text))), ("provisioning", js(&prov.map_or(String::new(), to_text))), ("expected", js(if by_fed { &n.federated_by[0] } else { &n.provisioned_by[0] }))])));
            }
        }
        if n.kind == "service" || n.kind == "agent" {
            let owned = shown(&n.s, "owner").is_some() || c.inc[i].iter().any(|&ei| c.edges[ei].kind == "owns");
            if !owned { found[slot("orphanIdentity")].push(one(obj(vec![]))); }
        }
    }
    let mut prov = |s: &Subject, id: &String, is_edge: bool, found: &mut Vec<Vec<Finding>>| {
        let (nodes, edges) = if is_edge { (vec![], vec![id.clone()]) } else { (vec![id.clone()], vec![]) };
        if s.claims.is_empty() && s.adj.is_empty() { found[slot("unsourced")].push(Finding { subject: id.clone(), nodes: nodes.clone(), edges: edges.clone(), path: empty_path(), detail: obj(vec![]) }); }
        for a in &s.attrs { if a.status == "conflict" { found[slot("sourceConflict")].push(Finding { subject: id.clone(), nodes: nodes.clone(), edges: edges.clone(), path: empty_path(), detail: obj(vec![("attribute", js(&a.name)), ("shown", js(&to_text(&a.value))), ("sources", jn(a.claims.len() as f64))]) }); } }
    };
    for n in &c.nodes { prov(&n.s, &n.id, false, &mut found); }
    for e in &c.edges { prov(&e.s, &e.id, true, &mut found); }

    let mut findings: Vec<J> = vec![];
    let (mut high, mut medium, mut low) = (0, 0, 0);
    for (k, f) in FINDINGS.iter().enumerate() {
        for x in found[k].drain(..) {
            findings.push(obj(vec![("id", js(&format!("f{}", findings.len() + 1))), ("kind", js(f[0])), ("principle", js(f[1])), ("severity", js(f[2])), ("subject", js(&x.subject)), ("nodes", jarr(&x.nodes)), ("edges", jarr(&x.edges)), ("path", x.path), ("detail", x.detail)]));
            match f[2] { "high" => high += 1, "medium" => medium += 1, _ => low += 1 }
        }
    }
    let mut chokes: Vec<(usize, usize)> = (0..c.edges.len()).filter(|&e| edge_count[e] > 1).map(|e| (edge_count[e], e)).collect();
    chokes.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)));
    let chokepoints: Vec<J> = chokes.iter().take(12).map(|x| obj(vec![("edge", js(&c.edges[x.1].id)), ("paths", jn(x.0 as f64))])).collect();
    let total = findings.len();
    obj(vec![("version", js(VERSION)), ("asOf", js(&c.as_of_text)), ("problems", problems), ("feeds", J::Arr(feeds)), ("realms", J::Arr(realms)), ("nodes", J::Arr(nodes_out)), ("edges", J::Arr(edges_out)), ("findings", J::Arr(findings)), ("chokepoints", J::Arr(chokepoints)),
        ("summary", obj(vec![("nodes", jn(s_nodes as f64)), ("principals", jn(s_princ as f64)), ("resources", jn(s_res as f64)), ("crown", jn(s_crown as f64)), ("edges", jn(s_edges as f64)), ("activeEdges", jn(s_active as f64)), ("conditionalEdges", jn(s_cond as f64)),
            ("findings", jn(total as f64)), ("high", jn(high as f64)), ("medium", jn(medium as f64)), ("low", jn(low as f64))]))])
}

/* --------------------------------------------------------------- provenance */

fn provenance(ds: &J, subject: &J) -> J {
    let c = prepare(ds);
    let head = |found: bool, kind: &str, attributes: J, feeds: Vec<J>, adj: Vec<J>| obj(vec![("version", js(VERSION)), ("subject", js(subject.text())), ("found", jb(found)), ("kind", js(kind)), ("attributes", attributes), ("feeds", J::Arr(feeds)), ("adjudications", J::Arr(adj))]);
    if !c.ok { return head(false, "", J::Arr(vec![]), vec![], vec![]); }
    let (s, kind): (&Subject, &str) = if let Some(k) = c.node_of(subject) { (&c.nodes[k].s, "node") } else if let Some(k) = c.edge_of(subject) { (&c.edges[k].s, "edge") } else { return head(false, "", J::Arr(vec![]), vec![], vec![]); };
    let direct = sources_of(s);
    let mut need = vec![false; c.feeds.len()];
    let mut list = direct.clone();
    let mut i = 0;
    while i < list.len() {
        let k = list[i]; i += 1;
        if need[k] { continue; }
        need[k] = true;
        for u in &c.feeds[k].upstream { if let Some(&x) = c.feed_ix.get(u) { if !need[x] { list.push(x); } } }
    }
    let feeds: Vec<J> = c.feeds.iter().enumerate().filter(|(k, _)| need[*k]).map(|(k, f)| obj(vec![("id", js(&f.id)), ("name", js(&f.name)), ("class", js(&f.class)), ("derivation", js(f.derivation)), ("upstream", jarr(&f.upstream)),
        ("roots", J::Arr(f.root_ix.iter().map(|&r| js(&c.feeds[r].id)).collect())), ("mechanism", js(&f.mechanism)), ("collector", js(&f.collector)), ("version", js(&f.version)), ("observer", jb(f.observer)), ("direct", jb(direct.contains(&k)))])).collect();
    let adj: Vec<J> = s.adj.iter().map(|a| obj(vec![("attribute", js(&a.attribute)), ("value", a.value.clone()), ("author", js(&a.author)), ("decidedAt", js(&a.decided_at)), ("note", js(&a.note))])).collect();
    head(true, kind, attrs_out(s), feeds, adj)
}

pub fn run_text(request: &str) -> String {
    let req = json::parse(request).unwrap_or(J::Null);
    let ds = req.get("dataset");
    let result = match req.get("op").as_str() {
        Some("analyze") => analyze(ds),
        Some("reach") => reach(ds, req.get("from"), req.get("mode"), req.get("block")),
        Some("who") => who(ds, req.get("to"), req.get("action"), req.get("mode"), req.get("block")),
        Some("matrix") => matrix(ds, req.get("mode"), req.get("block")),
        Some("provenance") => provenance(ds, req.get("subject")),
        _ => obj(vec![("version", js(VERSION)), ("error", js("unknown op"))]),
    };
    let mut out = String::new();
    json::write(&result, &mut out);
    out
}

/* ---------------------------------------------------------- WebAssembly ABI */
// The host writes a UTF-8 request into memory from whoamami_alloc, calls whoamami_run, and reads
// the result: four bytes of little-endian length, then UTF-8. It frees both buffers.

use std::alloc::{alloc, dealloc, Layout};

#[no_mangle]
pub extern "C" fn whoamami_alloc(len: usize) -> *mut u8 {
    unsafe { alloc(Layout::from_size_align_unchecked(len.max(1), 1)) }
}
/// # Safety
/// `ptr` and `len` must come from `whoamami_alloc`, or from `whoamami_run` (length plus four).
#[no_mangle]
pub unsafe extern "C" fn whoamami_free(ptr: *mut u8, len: usize) {
    dealloc(ptr, Layout::from_size_align_unchecked(len.max(1), 1));
}
/// # Safety
/// `ptr` must point at `len` bytes of UTF-8 written by the host.
#[no_mangle]
pub unsafe extern "C" fn whoamami_run(ptr: *const u8, len: usize) -> *mut u8 {
    let bytes = std::slice::from_raw_parts(ptr, len);
    let text = match std::str::from_utf8(bytes) {
        Ok(t) => run_text(t),
        Err(_) => String::from("{\"version\":\"0.1.0\",\"error\":\"request is not valid UTF-8\"}"),
    };
    let body = text.as_bytes();
    let p = whoamami_alloc(body.len() + 4);
    std::ptr::copy_nonoverlapping((body.len() as u32).to_le_bytes().as_ptr(), p, 4);
    std::ptr::copy_nonoverlapping(body.as_ptr(), p.add(4), body.len());
    p
}
