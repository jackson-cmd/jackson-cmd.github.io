#!/usr/bin/env python3
"""Build assets/data/venue-planner.json for /resources/where-to-submit/.

Every CCF 2026 conference in Network and Information Security, Artificial
Intelligence, and Software Engineering / Systems Software / Programming
Languages, every ICORE 2026 conference ranked A*, A, B or C in Cybersecurity
and Privacy (4604), Software Engineering (4612), Artificial Intelligence (4602),
Machine Learning (4611) and Computer Vision (4603), and a few web and data
venues (WWW, KDD, SIGIR, CIKM, WSDM, ICWSM, IMC).

Sources (all public):
  scripts/data/ccf2026_conferences.csv   CCF list, 7th edition (March 2026), from https://ccf.atom.im/
  scripts/data/icore2026.csv             https://portal.core.edu.au/conf-ranks/  (ICORE2026 export)
                     (both snapshots; refresh with --fetch-ranks when a new edition comes out)
  ccf-deadlines/     https://github.com/ccfddl/ccf-deadlines   (deadlines, acceptance rates)
  sec-deadlines/     https://github.com/sec-deadlines/sec-deadlines.github.io
  ai-deadlines/      https://github.com/huggingface/ai-deadlines
  se-deadlines/      https://github.com/se-deadlines/se-deadlines.github.io
  csconferences/     https://github.com/emeryberger/csconferences  (acceptance rates)
  scripts/data/security_acceptance_zhou.csv  (Jianying Zhou's security ranking, parsed;
                     refresh by hand from http://jianying.space/conference-ranking.html)
Scheduled by .github/workflows/update-deadlines.yml (weekly).

Run from the repository root:
  python3 scripts/build_venue_planner.py --src /tmp/venue-src --fetch
  python3 scripts/build_venue_planner.py --src /tmp/venue-src      (reuse a fetched copy)
"""
import argparse
import csv
import datetime as dt
import html as htmlmod
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

import yaml

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/data/venue-planner.json"
OLD_JS = ROOT / "assets/js/deadlines.js"
UA = {"User-Agent": "Mozilla/5.0 (venue-planner-builder)"}
REPOS = {
    "ccf-deadlines": "https://github.com/ccfddl/ccf-deadlines.git",
    "sec-deadlines": "https://github.com/sec-deadlines/sec-deadlines.github.io.git",
    "ai-deadlines": "https://github.com/huggingface/ai-deadlines.git",
    "se-deadlines": "https://github.com/se-deadlines/se-deadlines.github.io.git",
    "csconferences": "https://github.com/emeryberger/csconferences.git",
}
CCF_URL = "https://ccf.atom.im/"
CORE_URL = "https://portal.core.edu.au/conf-ranks/?search=&by=all&source=ICORE2026&sort=arank&page=1&do=Export"

AREAS = {"sec": "Security", "ai": "AI", "se": "Software", "web": "Web & data"}
CCF_FIELD = {"网络与信息安全": "sec", "人工智能": "ai", "软件工程/系统软件/程序设计语言": "se"}
CCF_SUB = {"SC": "sec", "AI": "ai", "SE": "se", "DB": "web", "MX": "web", "NW": "web", "HI": "web", "DS": "se"}
CORE_FOR = {"4604": "sec", "4612": "se", "4602": "ai", "4611": "ai", "4603": "ai"}
CORE_RANKS = ("A*", "A", "B", "C")
WEB_EXTRA = {"www", "kdd", "sigir", "cikm", "wsdm", "icwsm", "imc"}

# Same venue, different acronyms across lists (normalized).
ALIAS = {
    "csfw": "csf", "sigkdd": "kdd", "ifipsec": "sec", "acmwisec": "wisec", "acm_wisec": "wisec",
    "spoakland": "sp", "ieeesp": "sp", "eurosp": "eurosp", "ieeeeurosp": "eurosp",
    "usenixsec": "usenixsecurity", "uss": "usenixsecurity", "asiaccs": "asiaccs",
    "popets": "pets", "esecfse": "fse", "neurips": "neurips", "nips": "neurips",
    "ieeecec": "cec", "acmmm": "mm", "thewebconf": "www", "webconf": "www",
    "ihmmsec": "ihmmsec", "ctrsa": "ctrsa", "ifipwg119": "ifipwg119", "dbsec": "dbsec",
    "ieeesatml": "satml", "eurocrypt": "eurocrypt", "acmccs": "ccs", "ieeecsf": "csf",
    "acmasiaccs": "asiaccs", "ieeeeuros&p": "eurosp", "usenixsecuritysymposium": "usenixsecurity",
    "ecmlpkdd": "pkdd", "ase": "ase", "mlsys": "mlsys", "wicsa": "icsa",
}
DISPLAY = {"CSFW": "CSF", "SIGKDD": "KDD", "WICSA": "ICSA"}
# New venues that neither list ranks yet, added by hand: (id, abbr, name, area).
EXTRA = [
    ("satml", "SaTML", "IEEE Conference on Secure and Trustworthy Machine Learning", "sec"),
    ("sais", "SAIS", "USENIX Conference on Secure Agentic-AI Systems", "sec"),
]
OVERRIDES = ROOT / "scripts/venue_planner_overrides.yml"
CCF_CSV = ROOT / "scripts/data/ccf2026_conferences.csv"     # abbr, name, rank, type, field
CORE_CSV = ROOT / "scripts/data/icore2026.csv"              # ICORE2026 export
# Zhou's names -> key
ZHOU = {"IEEE S&P": "sp", "USENIX Sec": "usenixsecurity", "ACM CCS": "ccs", "NDSS": "ndss",
        "Eurocrypt": "eurocrypt", "Crypto": "crypto", "CHES": "ches", "FC": "fc", "IEEE EuroS&P": "eurosp",
        "ACNS": "acns", "ACSAC": "acsac", "ACM AsiaCCS": "asiaccs", "PETS": "pets", "Asiacrypt": "asiacrypt",
        "PKC": "pkc", "ESORICS": "esorics", "FSE": "fse", "ACM WiSec": "wisec", "RAID": "raid",
        "CT-RSA": "ctrsa", "IEEE CSF": "csf", "TCC": "tcc"}
# se-deadlines names whose research track has a suffix
SE_TRACK = {"re": "RE-RP", "refsq": "REFSQ-RT", "fse": "FSE", "icse": "ICSE"}

# --------------------------------------------------------------------------------------
# Topics. Keywords are matched (as whole words or word prefixes) against what the visitor
# types; "name" patterns tag venues by their full name when no hand-made entry exists.
TOPICS = [
    # id, label, area, query keywords, venue-name regex
    ("llmsec", "LLM and AI agent security", "sec",
     "llm, llms, large language model, language model, prompt injection, jailbreak, agent, agents, agentic, chatbot, chatgpt, gpt, copilot, rag, retrieval-augmented, mcp, tool use, ai safety, guardrail, red team, red-teaming, alignment, ai agent, foundation model",
     r"trustworthy machine learning|secure and trustworthy"),
    ("mlsec", "Machine learning security", "sec",
     "adversarial, poisoning, backdoor, trojan, membership inference, model extraction, model stealing, federated, robustness, evasion, deepfake, watermark, unlearning, trustworthy ai, ai security, ml security, model security",
     r"machine learning.*secur|secur.*machine learning|artificial intelligence.*secur|trustworth"),
    ("websec", "Web and browser security", "sec",
     "web, website, browser, javascript, phishing, xss, csrf, cookie, pwa, progressive web, extension, domain, dns, ens, homoglyph, url, cdn, http, https, ads, advertising, scam, fraud, spam, social media, search engine, seo",
     r"\bweb\b|internet"),
    ("netsec", "Network security", "sec",
     "network, ddos, intrusion, ids, firewall, botnet, traffic, bgp, routing, 5g, 6g, vpn, cellular, satellite",
     r"network|intrusion|communication"),
    ("syssec", "Systems and hardware security", "sec",
     "kernel, operating system, memory safety, exploit, sgx, tee, trusted execution, side channel, side-channel, spectre, rowhammer, hardware, firmware, sandbox, container, cloud, virtualization, rust, enclave, gpu",
     r"hardware|embedded|cloud|system security|trusted computing"),
    ("swsec", "Software security and vulnerabilities", "sec",
     "vulnerability, vulnerabilities, fuzzing, fuzzer, fuzz, bug, bugs, static analysis, symbolic execution, patch, patching, supply chain, malware, reverse engineering, binary, decompiler, cve, package, npm, pypi, dependency, exploit, code security, secure coding",
     r"vulnerab|malware|software secur"),
    ("crypto", "Cryptography", "sec",
     "cryptography, cryptographic, encryption, signature, zero-knowledge, zkp, zk, mpc, multi-party, homomorphic, post-quantum, pqc, quantum-safe, lattice, key exchange, hash, secret sharing, pairing, cryptanalysis, tls",
     r"crypt|encryption|pairing|provable security|sequences and their|coding|smart card"),
    ("privacy", "Privacy", "sec",
     "privacy, private, differential privacy, anonymity, anonymous, tor, gdpr, data protection, tracking, tracker, fingerprinting, deanonymization, location, consent, leak, leakage, surveillance",
     r"privacy|anonym"),
    ("usable", "Usable security and human factors", "sec",
     "user study, usable, usability, human factors, human, interview, interviews, perception, awareness, behavior, behaviour, developers, older adults, children, survey study",
     r"usab|human"),
    ("mobile", "Mobile and wireless security", "sec",
     "android, ios, mobile, app, apps, smartphone, wireless, bluetooth, wifi, wi-fi, cellular, nfc",
     r"mobile|wireless"),
    ("cps", "IoT and cyber-physical systems", "sec",
     "iot, internet of things, cyber-physical, vehicle, vehicles, automotive, car, drone, uav, industrial, ics, scada, smart home, voice assistant, medical device, power grid, robot, satellite, space",
     r"cyber-physical|critical infrastructure|internet of things|\biot\b|industrial|vehic|safety, reliability|space"),
    ("chain", "Blockchain and financial security", "sec",
     "blockchain, smart contract, smart contracts, defi, cryptocurrency, bitcoin, ethereum, wallet, nft, financial, finance, trading, fintech, payment, payments, stock, market",
     r"blockchain|financial|cryptocurrenc|business"),
    ("forensics", "Forensics, malware and cybercrime", "sec",
     "forensics, forensic, malware, cybercrime, threat intelligence, attribution, incident, incidents, ransomware, underground, abuse, intrusion detection, detection",
     r"forensic|cyber crime|cybercrime|intrusion|malware|watermark|information hiding|intelligence and security"),
    ("measure", "Measurement", "sec",
     "measurement, measuring, large-scale, in the wild, internet-wide, census, longitudinal, ecosystem, empirical study, crawl, crawling",
     r"measurement|monitoring"),
    ("formalsec", "Formal methods and access control", "sec",
     "formal verification, verified, formal, proof, proofs, model checking, protocol verification, information flow, access control, policy, policies, authorization, authentication",
     r"foundations|access control|formal|theory"),
    ("depend", "Dependability and safety", "sec",
     "dependability, dependable, reliability, reliable, fault, faults, fault tolerance, resilience, resilient, safety, availability, failure, failures, outage, outages, byzantine",
     r"dependab|reliab|fault|resilien|safety|stabilization"),
    ("ml", "Machine learning", "ai",
     "machine learning, deep learning, neural, neural network, learning, reinforcement learning, reinforcement, optimization, representation, generative, diffusion, transformer, benchmark, dataset, classification, foundation model",
     r"learning|neural|statistic"),
    ("llm", "LLMs and natural language processing", "ai",
     "llm, llms, large language model, language model, nlp, natural language, text, translation, dialogue, question answering, summarization, chatbot, gpt, prompt, prompting, rag, tokenization, speech, linguistics",
     r"linguistic|language|speech|text"),
    ("cv", "Computer vision and multimedia", "ai",
     "vision, image, images, video, visual, 3d, detection, segmentation, multimodal, multi-modal, face, biometric, biometrics, document, ocr, gesture, camera, point cloud",
     r"vision|image|video|visual|pattern|multimedia|document|face|gesture|biometric|graphics|3d"),
    ("agents", "Agents, planning and reasoning", "ai",
     "agent, agents, agentic, multi-agent, multiagent, planning, autonomous, game theory, mechanism design, negotiation, reasoning, decision making, tool use, llm agent",
     r"agent|planning|scheduling|autonomous|distributed artificial|game"),
    ("kr", "Knowledge, logic and search", "ai",
     "knowledge representation, knowledge graph, ontology, logic, constraint, constraints, sat, search, case-based, inductive logic, semantic web, commonsense",
     r"knowledge|logic|constraint|case-based|semantic|reasoning|satisfiability|heuristic|search"),
    ("evo", "Evolutionary and neural computation", "ai",
     "evolutionary, genetic algorithm, genetic, swarm, metaheuristic, neuroevolution, fuzzy",
     r"evolution|genetic|swarm|nature|fuzzy|neural computation"),
    ("robot", "Robotics", "ai",
     "robot, robots, robotics, manipulation, navigation, autonomous driving, slam, control",
     r"robot|automation|intelligent systems"),
    ("mltheory", "Learning theory and statistics", "ai",
     "learning theory, theory, pac, bandit, bandits, online learning, sample complexity, statistics, statistical, probabilistic, uncertainty, bayesian, causal, causality",
     r"learning theory|statistic|uncertainty|algorithmic learning"),
    ("data", "Data mining, recommendation and finance", "ai",
     "data mining, recommendation, recommender, graph, graphs, time series, forecasting, finance, financial, trading, stock, market, markets, anomaly detection, tabular, kdd, e-commerce",
     r"data mining|knowledge discovery|data|recommend"),
    ("se", "Software engineering", "se",
     "software engineering, software, empirical, maintenance, evolution, requirements, process, code review, devops, continuous integration, mining software, repository, repositories, github, developer, developers, open source, technical debt, refactoring, software architecture",
     r"software|requirements|maintenance|reuse|architecture|repositor|process|program comprehension"),
    ("testing", "Testing, debugging and repair", "se",
     "testing, test, tests, test generation, fuzzing, fuzz, fuzzer, mutation, debugging, fault localization, program repair, bug, bugs, flaky, regression, oracle, crash",
     r"testing|test|quality|reliability"),
    ("analysis", "Program analysis and verification", "se",
     "static analysis, program analysis, symbolic execution, verification, model checking, abstract interpretation, smt, formal methods, formal, runtime verification, type checking, dataflow, taint",
     r"analysis|verification|model checking|formal|static|runtime|program manipulation|automated technology"),
    ("pl", "Programming languages and compilers", "se",
     "programming language, programming languages, compiler, compilers, type system, types, semantics, functional programming, rust, jit, dsl, program synthesis, synthesis",
     r"programming|compiler|languages|functional|object-oriented|partial evaluation|synthesis"),
    ("ai4se", "AI and LLMs for code", "se",
     "llm for code, code generation, code llm, code llms, copilot, coding agent, coding agents, ai for software, code model, code models, code completion, llm-based, swe-bench, vibe coding, ai-generated code",
     r"artificial intelligence.*software|software.*artificial intelligence|knowledge engineering"),
    ("systems", "Operating and distributed systems", "se",
     "operating system, operating systems, os, kernel, distributed system, distributed systems, storage, file system, cloud, virtualization, serverless, middleware, performance, microservice, microservices, datacenter, database systems",
     r"operating system|middleware|distributed|performance|system"),
    ("services", "Services, models and information systems", "se",
     "web service, web services, service-oriented, model-driven, uml, business process, information systems, enterprise, cloud services",
     r"service|model driven|model-driven|information systems|web engineering|internetware|complex computer|co-design|business"),
    ("webir", "Web, search and social media", "web",
     "web, search, information retrieval, retrieval, social media, social network, social networks, recommendation, recommender, misinformation, disinformation, user behavior, online platform, platforms, content moderation, ranking, web mining, online, internet",
     r"web|retrieval|social|information and knowledge|search"),
]

# Hand-made tags for the venues people ask about most: topics they are strong in, and
# whether they take papers from the whole area (general = matches any topic of its area).
HAND = {
    # security, general
    "ccs": ("llmsec mlsec websec netsec syssec swsec crypto privacy usable mobile cps chain forensics measure formalsec", True),
    "sp": ("llmsec mlsec websec netsec syssec swsec crypto privacy usable mobile cps chain forensics measure formalsec", True),
    "usenixsecurity": ("llmsec mlsec websec netsec syssec swsec crypto privacy usable mobile cps chain forensics measure", True),
    "ndss": ("llmsec mlsec websec netsec syssec swsec privacy mobile cps chain forensics measure", True),
    "eurosp": ("llmsec mlsec websec netsec syssec swsec crypto privacy usable mobile cps formalsec", True),
    "asiaccs": ("llmsec mlsec websec netsec syssec swsec crypto privacy mobile cps chain", True),
    "acsac": ("mlsec websec netsec syssec swsec mobile cps forensics measure", True),
    "esorics": ("mlsec websec netsec syssec swsec crypto privacy formalsec", True),
    "raid": ("mlsec websec netsec syssec swsec forensics measure", False),
    "dimva": ("syssec swsec forensics netsec websec", False),
    "acns": ("crypto netsec privacy mlsec", True),
    "securecomm": ("netsec mobile privacy", True),
    "codaspy": ("privacy websec mlsec swsec mobile formalsec", True),
    "isc": ("crypto netsec swsec", True),
    "icics": ("crypto netsec privacy", True),
    "sec": ("privacy usable netsec", True),
    "nss": ("netsec", True),
    "ares": ("depend forensics", True),
    "ispec": ("crypto", True),
    "trustcom": ("netsec privacy cps", True),
    "nspw": ("usable", True),
    "hotsec": ("llmsec", True),
    "sais": ("llmsec mlsec syssec swsec", False),
    "cans": ("crypto netsec", False),
    "satml": ("llmsec mlsec privacy", False),
    "pets": ("privacy websec usable measure", False),
    "soups": ("usable privacy", False),
    "wisec": ("mobile netsec privacy cps", False),
    "fc": ("chain crypto", False),
    "aft": ("chain crypto", False),
    "pam": ("measure netsec websec", False),
    "imc": ("measure netsec websec privacy webir", False),
    "dfrws": ("forensics", False),
    "icdf2c": ("forensics", False),
    "ifipwg119": ("forensics", False),
    "dsn": ("depend syssec systems", False),
    "srds": ("depend systems", False),
    "csf": ("formalsec crypto privacy", False),
    "sacmat": ("formalsec privacy", False),
    "dbsec": ("privacy formalsec", False),
    "drm": ("crypto", False),
    "ihmmsec": ("forensics mlsec cv", False),
    "blocksys": ("chain mlsec", False),
    "cscloud": ("syssec", False),
    "inscrypt": ("crypto", False),
    "acisp": ("crypto privacy", True),
    "safecomp": ("depend cps", False),
    "trustbus": ("privacy", False),
    "ijcb": ("cv mlsec", False),
    # crypto
    "crypto": ("crypto", False), "eurocrypt": ("crypto", False), "asiacrypt": ("crypto", False),
    "tcc": ("crypto", False), "pkc": ("crypto", False), "ches": ("crypto syssec", False),
    "ctrsa": ("crypto", False), "sac": ("crypto", False), "fsecrypto": ("crypto", False),
    # ai
    "neurips": ("ml llm cv agents mltheory data mlsec", True),
    "icml": ("ml llm agents mltheory data", True),
    "iclr": ("ml llm cv agents mltheory", True),
    "aaai": ("ml llm cv agents kr data", True),
    "ijcai": ("ml llm agents kr data", True),
    "ecai": ("ml agents kr", True),
    "acl": ("llm", False), "emnlp": ("llm", False), "naacl": ("llm", False), "eacl": ("llm", False),
    "coling": ("llm", False), "conll": ("llm", False), "nlpcc": ("llm", False), "aacl": ("llm", False),
    "cvpr": ("cv ml", False), "iccv": ("cv ml", False), "eccv": ("cv ml", False),
    "aamas": ("agents", False), "icaps": ("agents kr", False), "kr": ("kr", False),
    "colt": ("mltheory ml", False), "uai": ("mltheory ml", False), "aistats": ("mltheory ml", False),
    "alt": ("mltheory", False), "icra": ("robot", False), "iros": ("robot", False),
    "kdd": ("data ml webir chain", False), "www": ("webir websec privacy measure data", False),
    "sigir": ("webir llm data", False), "cikm": ("webir data", False), "wsdm": ("webir data", False),
    "icwsm": ("webir measure", False),
    # software
    "icse": ("se testing analysis ai4se pl", True), "fse": ("se testing analysis ai4se", True),
    "ase": ("se testing analysis ai4se", True), "issta": ("testing analysis ai4se", False),
    "icst": ("testing", False), "msr": ("se ai4se", False), "icsme": ("se", False), "saner": ("se analysis", False),
    "icpc": ("se ai4se", False), "esem": ("se", False), "ease": ("se", False), "re": ("se", False),
    "refsq": ("se", False), "issre": ("testing depend", False), "scam": ("analysis", False),
    "pldi": ("pl analysis", False), "popl": ("pl analysis", False), "oopsla": ("pl analysis se", False),
    "ecoop": ("pl", False), "icfp": ("pl", False), "cc": ("pl", False), "sas": ("analysis", False),
    "vmcai": ("analysis", False), "fm": ("analysis", False), "cav": ("analysis", False), "tacas": ("analysis", False),
    "sosp": ("systems", False), "osdi": ("systems", False), "hotos": ("systems", False), "middleware": ("systems services", False),
    "eurosys": ("systems", False), "atc": ("systems", False), "sigmetrics": ("systems measure", False),
    "apsec": ("se testing", True), "compsac": ("se", True), "qrs": ("testing depend swsec", True),
    "seke": ("se ai4se", True), "internetware": ("se services", True),
}

STOPWORDS = set("of the and on in for a an international conference symposium workshop acm ieee annual usenix ifip on joint european asian asia pacific".split())


def norm(s):
    s = (s or "").lower().split("(")[0]
    s = re.sub(r"\b(19|20)\d\d\b", "", s)
    return re.sub(r"[^a-z0-9]", "", s)


def key(s):
    k = norm(s)
    return ALIAS.get(k, k)


def keys_of(s):
    k = key(s)
    out = [k]
    for pre in ("ieee", "acm", "ifip"):
        if k.startswith(pre) and len(k) > len(pre) + 1:
            out.append(ALIAS.get(k[len(pre):], k[len(pre):]))
    return out


def words(s):
    return {w for w in re.findall(r"[a-z]+", (s or "").lower()) if w not in STOPWORDS and len(w) > 2}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def fetch(src):
    """Deadline and acceptance-rate sources change weekly; fetch them every run."""
    src.mkdir(parents=True, exist_ok=True)
    for name, url in REPOS.items():
        d = src / name
        if d.exists():
            subprocess.run(["git", "-C", str(d), "pull", "-q", "--ff-only"], check=False)
        else:
            subprocess.run(["git", "clone", "-q", "--depth", "1", url, str(d)], check=True)


def fetch_ranks():
    """The CCF and CORE lists change every few years; refresh the snapshots by hand."""
    t = get(CCF_URL).decode("utf-8", errors="replace")
    if "第七版" not in t:
        sys.exit("ccf.atom.im no longer shows the 7th edition; check the CCF list first")
    rows = []
    for r in re.findall(r"<tr[^>]*>(.*?)</tr>", t, re.S):
        cells = [htmlmod.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", r, re.S)]
        if len(cells) == 6 and cells[0] != "序号":
            rows.append(cells[1:])
    with open(CCF_CSV, "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows(rows)
    CORE_CSV.write_bytes(get(CORE_URL))


# ------------------------------------------------------------------------- rank lists
def ccf_list():
    rows = []
    with open(CCF_CSV, encoding="utf-8") as f:
        for abbr, name, rank, kind, field in csv.reader(f):
            if kind == "会议":
                rows.append(dict(abbr=abbr, name=name, rank=rank, field=field))
    return rows


def core_list():
    rows = []
    with open(CORE_CSV, encoding="utf-8", errors="replace") as f:
        for r in csv.reader(f):
            if len(r) < 6:
                continue
            fors = [x for x in r[6:] if x]
            rows.append(dict(id=r[0], name=r[1], abbr=r[2], rank=r[4].strip(), fors=fors))
    return rows


# ------------------------------------------------------------------------- deadlines
def tzinfo(label):
    label = (label or "AoE").strip()
    if label.lower() in ("aoe", "anywhere on earth", "utc-12", "gmt-12"):
        return dt.timezone(dt.timedelta(hours=-12)), "AoE"
    m = re.fullmatch(r"(?:UTC|GMT)\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?", label, re.I)
    if m:
        sign = 1 if m.group(1) == "+" else -1
        return dt.timezone(sign * dt.timedelta(hours=int(m.group(2)), minutes=int(m.group(3) or 0))), label.upper().replace("GMT", "UTC")
    if label.upper() in ("UTC", "GMT"):
        return dt.timezone.utc, "UTC"
    fixed = {"PST": -8, "PDT": -7, "EST": -5, "EDT": -4, "CET": 1, "CEST": 2, "JST": 9, "KST": 9, "BST": 1}
    if label.upper() in fixed:
        return dt.timezone(dt.timedelta(hours=fixed[label.upper()])), label.upper()
    try:
        return ZoneInfo(label), label
    except Exception:
        return dt.timezone(dt.timedelta(hours=-12)), "AoE"


def parse_when(s, tz):
    s = str(s or "").strip()
    if not re.match(r"\d{4}-\d{2}-\d{2}", s):
        return None
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            t = dt.datetime.strptime(s, fmt)
            if fmt == "%Y-%m-%d":
                t = t.replace(hour=23, minute=59)
            return t.replace(tzinfo=tz)
        except ValueError:
            continue
    return None


def ev(when, kind, label, year, link, tzl, src):
    return dict(when=when, kind=kind, label=label or "", year=year, link=link or "", tz=tzl, src=src)


def load_yaml(p):
    try:
        return yaml.safe_load(Path(p).read_text(encoding="utf-8").replace("\t", "  ")) or []
    except Exception as e:
        print("skip", p, e, file=sys.stderr)
        return []


def sec_source(src):
    out = {}
    for c in load_yaml(src / "sec-deadlines/_data/conferences.yml"):
        tz, tzl = tzinfo(c.get("timezone"))
        dls = c.get("deadline") or []
        if isinstance(dls, str):
            dls = [dls]
        evs = []
        for i, d in enumerate(dls):
            w = parse_when(d, tz)
            if w:
                evs.append(ev(w, "paper", f"Cycle {i + 1}" if len(dls) > 1 else "", c.get("year"), c.get("link"), tzl, "sec-deadlines"))
        note = (c.get("comment") or c.get("note") or "").strip()
        for e in evs:
            e["note"] = note
        for k in keys_of(c.get("name", "")):
            out.setdefault(k, []).extend(evs)
    return out


def ai_source(src):
    out = {}
    for p in sorted((src / "ai-deadlines/src/data/conferences").glob("*.yml")):
        for c in load_yaml(p):
            if not isinstance(c, dict):
                continue
            evs = []
            dls = c.get("deadlines")
            if isinstance(dls, list):
                for d in dls:
                    t = (d.get("type") or "").lower()
                    if t not in ("abstract", "paper", "submission"):
                        continue
                    tz, tzl = tzinfo(d.get("timezone") or c.get("timezone"))
                    w = parse_when(d.get("date"), tz)
                    if w:
                        lab = d.get("label") or ""
                        cyc = re.search(r"(cycle\s*\d+|round\s*\d+|[a-z]+ cycle)", lab, re.I)
                        evs.append(ev(w, "abstract" if t == "abstract" else "paper", cyc.group(1).title() if cyc else "",
                                      c.get("year"), c.get("link"), tzl, "ai-deadlines"))
            else:
                tz, tzl = tzinfo(c.get("timezone"))
                for f, kind in (("abstract_deadline", "abstract"), ("deadline", "paper")):
                    w = parse_when(c.get(f), tz)
                    if w:
                        evs.append(ev(w, kind, "", c.get("year"), c.get("link"), tzl, "ai-deadlines"))
            for k in keys_of(c.get("title", "")):
                out.setdefault(k, []).extend(evs)
    return out


def se_source(src):
    out = {}
    for c in load_yaml(src / "se-deadlines/_data/conferences.yml"):
        name = c.get("name", "")
        dls = c.get("deadline") or []
        if isinstance(dls, str):
            dls = [dls]
        tz, tzl = tzinfo(c.get("timezone"))
        evs = []
        for i, d in enumerate(dls):
            w = parse_when(d, tz)
            if w:
                evs.append(ev(w, "paper", f"Cycle {i + 1}" if len(dls) > 1 else "", c.get("year"), c.get("link"), tzl, "se-deadlines"))
        note = (c.get("note") or "").strip()
        for e in evs:
            e["note"] = note
        out.setdefault(name, []).extend(evs)
    return out


def ccf_source(src):
    out, dblp, desc = {}, {}, {}
    for p in sorted((src / "ccf-deadlines/conference").rglob("*.yml")):
        if p.name == "types.yml":
            continue
        for c in load_yaml(p):
            if not isinstance(c, dict):
                continue
            area = CCF_SUB.get(c.get("sub"), "x")
            evs = []
            for conf in c.get("confs") or []:
                tz, tzl = tzinfo(conf.get("timezone"))
                for tl in conf.get("timeline") or []:
                    note = (tl.get("comment") or "").strip()
                    a = parse_when(tl.get("abstract_deadline"), tz)
                    if a:
                        evs.append(ev(a, "abstract", note if len(note) < 40 else "", conf.get("year"), conf.get("link"), tzl, "ccf-deadlines"))
                    d = parse_when(tl.get("deadline"), tz)
                    if d:
                        e = ev(d, "paper", note if len(note) < 40 else "", conf.get("year"), conf.get("link"), tzl, "ccf-deadlines")
                        e["note"] = note if len(note) >= 40 else ""
                        evs.append(e)
            for k in keys_of(c.get("title", "")):
                out.setdefault((area, k), []).extend(evs)
                if c.get("dblp"):
                    dblp[(area, k)] = c["dblp"]
                if c.get("description"):
                    desc[(area, k)] = c["description"]
    return out, dblp, desc


# ------------------------------------------------------------------------- acceptance
def rate_sources(src, zhou_csv):
    """Returns {(area, key): {year: (accepted, submitted, source)}} merged by priority."""
    data = {}

    def put(area, k, year, acc, sub, source, prio):
        try:
            year, acc, sub = int(year), int(float(acc)), int(float(sub))
        except (TypeError, ValueError):
            return
        if sub <= 0 or acc <= 0 or acc > sub:
            return
        cell = data.setdefault((area, k), {})
        old = cell.get(year)
        if old is None or prio < old[3]:
            cell[year] = (acc, sub, source, prio)

    if zhou_csv and Path(zhou_csv).exists():
        for r in csv.DictReader(open(zhou_csv, encoding="utf-8")):
            k = ZHOU.get(r["conference"])
            if k and r.get("submissions") and r.get("accepted"):
                put("sec", "fsecrypto" if k == "fse" else k, r["year"], r["accepted"], r["submissions"], "Jianying Zhou's security conference ranking", 0)
    cs_area = {"Security": "sec", "Crypt": "sec", "AI": "ai", "ML": "ai", "NLP": "ai", "Vision": "ai", "Robotics": "ai",
               "SE": "se", "PL": "se", "OS": "se", "Logic": "se", "Metrics": "web", "Web+IR": "web", "DB": "web", "Networks": "web"}
    per = {}
    for r in csv.DictReader(open(src / "csconferences/csconferences.csv", encoding="utf-8")):
        a = cs_area.get(r["Area"])
        if not a:
            continue
        try:
            acc, sub = int(r["Accepted"]), int(r["Submitted"])
        except ValueError:
            continue
        k = key(r["Conference"])
        if a == "sec" and k == "fse":
            k = "fsecrypto"
        x = per.setdefault((a, k, int(r["Year"])), [0, 0])
        x[0] += acc
        x[1] += sub
    for (a, k, y), (acc, sub) in per.items():
        put(a, k, y, acc, sub, "csconferences (Emery Berger)", 1)
    for p in sorted((src / "ccf-deadlines/accept_rates").rglob("*.yml")):
        area = CCF_SUB.get(p.parent.name, "x")
        for c in load_yaml(p):
            k = key(c.get("title", ""))
            if area == "sec" and k == "fse":
                k = "fsecrypto"
            for x in c.get("accept_rates") or []:
                put(area, k, x.get("year"), x.get("accepted"), x.get("submitted"), "ccf-deadlines", 2)
    st = load_yaml(src / "se-deadlines/_data/conference_statistics.yml") or {}
    if isinstance(st, dict):
        for name, lst in st.items():
            for x in lst or []:
                put("se", key(name), x.get("year"), x.get("accepted"), x.get("submissions"), "se-deadlines", 3)
    return data


def old_rates():
    out = {}
    if not OLD_JS.exists():
        return out
    pat = re.compile(r'abbr: "([^"]+)", name: "[^"]+", track: "([A-Za-z]+)", ccf: "[^"]*", core: "[^"]*", rate: ([0-9.]+|null)')
    for abbr, track, rate in pat.findall(OLD_JS.read_text(encoding="utf-8")):
        if rate != "null":
            area = "sec" if track == "Security" else "ai"
            k = key(abbr)
            if area == "sec" and k == "fse":
                k = "fsecrypto"
            out[(area, k)] = float(rate)
    return out


def summarize_rate(years, now_year):
    ys = sorted((y for y in years if y >= now_year - 8), reverse=True)[:3]
    if not ys:
        return None
    acc = sum(years[y][0] for y in ys)
    sub = sum(years[y][1] for y in ys)
    srcs = sorted({years[y][2] for y in ys})
    span = f"{min(ys)}–{max(ys)}" if len(ys) > 1 else str(ys[0])
    return dict(pct=round(100 * acc / sub, 1), years=span, n=len(ys), acc=acc, sub=sub, src="; ".join(srcs),
                detail=[dict(y=y, a=years[y][0], s=years[y][1]) for y in sorted(ys)])


# ------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, type=Path)
    ap.add_argument("--fetch", action="store_true", help="clone or update the deadline and rate sources into --src")
    ap.add_argument("--fetch-ranks", action="store_true", help="refresh the CCF and ICORE snapshots in scripts/data")
    ap.add_argument("--zhou", default=str(ROOT / "scripts/data/security_acceptance_zhou.csv"),
                    help="Jianying Zhou's per-year security acceptance numbers (parsed snapshot of jianying.space)")
    ap.add_argument("--today", default="")
    args = ap.parse_args()
    if args.fetch_ranks:
        fetch_ranks()
    if args.fetch:
        fetch(args.src)
    now = dt.datetime.now(dt.timezone.utc)
    if args.today:
        now = dt.datetime.fromisoformat(args.today).replace(tzinfo=dt.timezone.utc)
    horizon = now + dt.timedelta(days=550)

    ccf = ccf_list()
    core = core_list()
    core_by_key = {}
    for r in core:
        if r["rank"] in CORE_RANKS or True:
            for k in keys_of(r["abbr"]):
                core_by_key.setdefault(k, []).append(r)

    venues, used_core = [], set()

    def core_match(abbr, name, area):
        cands = []
        for k in keys_of(abbr):
            cands += core_by_key.get(k, [])
        if not cands:
            w = words(name)
            best = None
            for r in core:
                ww = words(r["name"])
                if w and ww:
                    j = len(w & ww) / len(w | ww)
                    if j >= 0.75 and (best is None or j > best[0]):
                        best = (j, r)
            if best:
                cands = [best[1]]
        if len(cands) > 1:
            same = [r for r in cands if any(CORE_FOR.get(f) == area for f in r["fors"])]
            cands = same or cands
        return cands[0] if cands else None

    for r in ccf:
        area = CCF_FIELD.get(r["field"])
        k = key(r["abbr"])
        if not area and k in WEB_EXTRA:
            area = "web"
        if not area:
            continue
        cm = core_match(r["abbr"], r["name"], area)
        vid = k if not (area == "sec" and k == "fse") else "fsecrypto"
        venues.append(dict(id=vid, abbr=DISPLAY.get(r["abbr"], r["abbr"]), ccfname=r["name"], area=area, ccf=r["rank"],
                           core=cm["rank"] if cm and cm["rank"] in CORE_RANKS else None,
                           corenote=cm["rank"] if cm and cm["rank"] not in CORE_RANKS else "",
                           corename=cm["name"] if cm else "", coreabbr=cm["abbr"] if cm else ""))
        if cm:
            used_core.add(cm["id"] + cm["abbr"])
    ccf_by_key = {}
    for r in ccf:
        for k in keys_of(r["abbr"]):
            ccf_by_key.setdefault(k, []).append(r)
    have = {v["id"] for v in venues}
    for r in core:
        if r["rank"] not in CORE_RANKS or (r["id"] + r["abbr"]) in used_core:
            continue
        areas = [CORE_FOR[f] for f in r["fors"] if f in CORE_FOR]
        k = key(r["abbr"])
        if not areas and k in WEB_EXTRA:
            areas = ["web"]
        if not areas:
            continue
        vid = k
        if vid in have:
            vid = f"{k}-{areas[0]}"
        if vid in have:
            continue
        have.add(vid)
        # CCF may list it in another field (e.g. SIGMETRICS under architecture); same acronym and name.
        cr = next((c for c in ccf_by_key.get(k, []) if len(words(c["name"]) & words(r["name"])) >= 2), None)
        venues.append(dict(id=vid, abbr=r["abbr"].replace("_", " "), ccfname=cr["name"] if cr else "", area=areas[0],
                           ccf=cr["rank"] if cr else None, core=r["rank"], corenote="",
                           corename=r["name"], coreabbr=r["abbr"]))
    for vid, abbr, name, area in EXTRA:
        if vid not in have:
            have.add(vid)
            venues.append(dict(id=vid, abbr=abbr, ccfname="", area=area, ccf=None, core=None, corenote="",
                               corename=name, coreabbr="", new=True))

    sec, ai, se = sec_source(args.src), ai_source(args.src), se_source(args.src)
    ccfd, dblp, desc = ccf_source(args.src)
    rates = rate_sources(args.src, args.zhou)
    olds = old_rates()

    def lookup(v):
        ks = [v["id"]] + keys_of(v["abbr"]) + (keys_of(v["coreabbr"]) if v["coreabbr"] else [])
        if v["id"] == "fsecrypto":
            ks = ["fsecrypto"]
        ks = list(dict.fromkeys(ks))
        groups = []
        if v["area"] == "sec":
            groups.append([e for k in ks for e in sec.get(k, [])] if v["id"] != "fsecrypto" else sec.get("fse", []))
        if v["area"] == "ai":
            groups.append([e for k in ks for e in ai.get(k, [])])
        if v["area"] == "se":
            name = SE_TRACK.get(v["id"], v["abbr"])
            groups.append(se.get(name, []))
        if v["area"] == "web":
            groups.append([e for k in ks for e in ai.get(k, [])])
        area_keys = [(v["area"], k) for k in ks] + [(a, k) for k in ks for a in ("web", "sec", "ai", "se") if a != v["area"]]
        if v["id"] == "fsecrypto":
            area_keys = [("sec", "fse")]
        if v["id"] == "fse":
            area_keys = [("se", "fse"), ("se", "esecfse")]
        cc = []
        for ak in area_keys:
            if ccfd.get(ak):
                cc = ccfd[ak]
                break
        groups.append(cc)
        dk = next((dblp[ak] for ak in area_keys if ak in dblp), "")
        ds = next((desc[ak] for ak in area_keys if ak in desc), "")
        return groups, dk, ds

    def roll(e, lo):
        when, yr = e["when"], e["year"] or 0
        while when < lo:
            try:
                when = when.replace(year=when.year + 1)
            except ValueError:
                when = when.replace(year=when.year + 1, day=28)
            yr += 1
        return dict(e, when=when, year=yr)

    def pick_deadlines(groups, manual):
        lo = now - dt.timedelta(hours=12)
        up = [e for e in manual if lo <= e["when"] <= horizon]
        for g in groups:
            got = [e for e in g if lo <= e["when"] <= horizon]
            if got:
                return up + got, False, None
        if up:
            return up, False, None
        if not any(e["year"] for g in groups for e in g):
            return [], False, None
        # Not announced: repeat the latest edition one year on, from the source with the newest edition.
        best = max(groups, key=lambda g: max([e["year"] or 0 for e in g] or [0]))
        last = max(e["year"] or 0 for e in best)
        cur = [e for e in best if (e["year"] or 0) == last]
        prev = [e for e in best if (e["year"] or 0) == last - 1]
        out = [roll(e, lo) for e in cur]
        # A source sometimes lists only the first cycle of the newest edition: fill the other
        # cycles from the edition before, unless a date within 45 days already covers them.
        if sum(e["kind"] == "paper" for e in prev) > sum(e["kind"] == "paper" for e in cur):
            for e in prev:
                r = roll(e, lo)
                if all(abs((r["when"] - o["when"]).days) > 45 or r["kind"] != o["kind"] for o in out):
                    out.append(r)
        out = [e for e in out if e["when"] <= now + dt.timedelta(days=400)]
        return out, True, last

    manual = {}
    for vid, lst in (yaml.safe_load(OVERRIDES.read_text(encoding="utf-8")) or {}).items() if OVERRIDES.exists() else []:
        for x in lst:
            tz, tzl = tzinfo(x.get("tz"))
            w = parse_when(x["date"], tz)
            if w:
                e = ev(w, x.get("kind", "paper"), x.get("label", ""), x.get("year"), x.get("link"), tzl, "checked on the official call for papers")
                e["note"] = x.get("note", "")
                manual.setdefault(vid, []).append(e)

    out, nodates = [], []
    for v in venues:
        groups, dk, ds = lookup(v)
        evs, expected, base = pick_deadlines(groups, manual.get(v["id"], []))
        uniq = {}
        for e in evs:
            uniq.setdefault((e["kind"], e["when"].astimezone(dt.timezone.utc).strftime("%Y-%m-%d")), e)
        evs = sorted(uniq.values(), key=lambda e: e["when"])
        link = next((e["link"] for e in reversed(evs) if e["link"]), "")
        if not link:
            past = sorted([e for g in groups for e in g if e["link"]], key=lambda e: e["year"] or 0)
            link = past[-1]["link"] if past else ""
        k_rate = (v["area"], v["id"])
        yrs = {}
        for kk in [k_rate] + [(v["area"], k) for k in keys_of(v["abbr"])] + ([(v["area"], k) for k in keys_of(v["coreabbr"])] if v["coreabbr"] else []):
            if v["id"] == "fsecrypto" and kk != ("sec", "fsecrypto"):
                continue
            for y, x in rates.get(kk, {}).items():
                if y not in yrs or x[3] < yrs[y][3]:
                    yrs[y] = x
            if v["area"] == "web":
                for a in ("web", "ai", "se", "sec"):
                    for y, x in rates.get((a, kk[1]), {}).items():
                        yrs.setdefault(y, x)
        rate = summarize_rate(yrs, now.year)
        if not rate and k_rate in olds:
            rate = dict(pct=olds[k_rate], years="", n=0, src="earlier version of this site (last three editions)", detail=[])
        name = v["corename"] if (v["corename"] and (" " not in v["ccfname"][10:40] or not v["ccfname"])) else (v["ccfname"] or v["corename"])
        if ds and len(ds) > 12 and not re.search(r"[a-z][A-Z]", ds):
            name = ds
        name = re.sub(r"\s*\((?:was|previously|formerly|changed|duplicate)[^)]*\)?", "", name).strip()
        name = re.sub(r"\s+", " ", name)
        hand = HAND.get(v["id"])
        if hand:
            topics, general = hand[0].split(), hand[1]
        else:
            low = (name + " " + v["ccfname"]).lower()
            topics = [t[0] for t in TOPICS if (t[2] == v["area"] or v["area"] == "web") and re.search(t[4], low)]
            general = not topics
        rec = dict(id=v["id"], abbr=v["abbr"], name=name, area=v["area"], ccf=v["ccf"], core=v["core"],
                   topics=topics, general=general, link=link,
                   dblp=f"https://dblp.org/db/conf/{dk}/index.html" if dk else "")
        if v.get("corenote"):
            rec["corenote"] = v["corenote"]
        if v.get("new"):
            rec["new"] = True
        if rate:
            rec["rate"] = rate
        if evs:
            rec["deadlines"] = [dict(utc=e["when"].astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
                                     local=e["when"].strftime("%Y-%m-%d %H:%M"), tz=e["tz"], kind=e["kind"],
                                     label=e["label"], year=e["year"], link=e["link"],
                                     note=(e.get("note") or "")[:220], src=e["src"]) for e in evs]
            if expected:
                rec["expected"] = base
        else:
            nodates.append(v["abbr"])
        out.append(rec)

    tier = {"A*": 4, "A": 3, "B": 2, "C": 1}
    ccft = {"A": 4, "B": 3, "C": 2}
    out.sort(key=lambda r: (-(max(tier.get(r["core"], 0), ccft.get(r["ccf"], 0))), r["abbr"].lower()))
    meta = dict(updated=now.strftime("%Y-%m-%d"),
                counts=dict(total=len(out), **{a: sum(1 for r in out if r["area"] == a) for a in AREAS},
                            ccf=sum(1 for r in out if r["ccf"]), core=sum(1 for r in out if r["core"]),
                            dated=sum(1 for r in out if r.get("deadlines") and "expected" not in r),
                            expected=sum(1 for r in out if "expected" in r),
                            rated=sum(1 for r in out if r.get("rate"))),
                areas=AREAS,
                topics=[dict(id=t[0], label=t[1], area=t[2], kw=[x.strip() for x in t[3].split(",") if x.strip()]) for t in TOPICS],
                venues=out)
    # Keep the old file (and its date) when nothing but the build date would change, so the
    # scheduled workflow commits only real updates.
    if OUT.exists():
        try:
            old = json.loads(OUT.read_text(encoding="utf-8"))
            if {k: v for k, v in old.items() if k != "updated"} == json.loads(json.dumps({k: v for k, v in meta.items() if k != "updated"}, ensure_ascii=False)):
                print("no change")
                return 0
        except ValueError:
            pass
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (ROOT / "_data/venue_planner_meta.yml").write_text(yaml.safe_dump(dict(updated=meta["updated"], **meta["counts"]), sort_keys=False), encoding="utf-8")
    print(json.dumps(meta["counts"]))
    print("no dates:", len(nodates))
    return 0


if __name__ == "__main__":
    sys.exit(main())
