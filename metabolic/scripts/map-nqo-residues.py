#!/usr/bin/env python3
"""Maps residues named by Gutierrez-Fernandez et al. 2020 (Nat Commun 11, 4135, Thermus thermophilus complex I, PDB 4HEA) onto the human subunits of PDB 5XTD.

Run: python3 metabolic/scripts/map-nqo-residues.py path/to/opm path/to/4HEA.cif     (4HEA.cif from https://files.rcsb.org/download/4HEA.cif)
Needs biopython and gemmi. Each human chain is paired with the 4HEA entity it aligns best to (global BLOSUM62 alignment), then the residue is carried across
and kept only when both residues are the same amino acid. Prints the table that CURATED in build-cI-paths.py is taken from; residues whose alignment gives a
different amino acid are left out (Nqo14 E112, Nqo11 E32, Nqo8 E130 and D72, Nqo13 K345).
"""
import sys
import gemmi, json
from Bio import Align
from Bio.Align import substitution_matrices
three={'ALA':'A','ARG':'R','ASN':'N','ASP':'D','CYS':'C','GLN':'Q','GLU':'E','GLY':'G','HIS':'H','ILE':'I','LEU':'L','LYS':'K','MET':'M','PHE':'F','PRO':'P','SER':'S','THR':'T','TRP':'W','TYR':'Y','VAL':'V'}
hum={}
OPM_DIR, CIF = sys.argv[1], sys.argv[2]
for l in open(OPM_DIR + '/5xtd.pdb'):
    if l.startswith('ATOM') and l[12:16].strip()=='CA' and l[21] in 'sirljkm':
        hum.setdefault(l[21],[]).append((int(l[22:26]),three.get(l[17:20],'X')))
st=gemmi.read_structure(CIF); st.setup_entities()
tth={}
for e in st.entities:
    if e.entity_type.name=='Polymer' and int(e.name)>=8: tth[int(e.name)]=''.join(gemmi.find_tabulated_residue(r).one_letter_code.upper() if gemmi.find_tabulated_residue(r) else 'X' for r in e.full_sequence)
al=Align.PairwiseAligner(); al.substitution_matrix=substitution_matrix=substitution_matrices.load('BLOSUM62'); al.open_gap_score=-10; al.extend_gap_score=-0.5; al.mode='global'
best={}
for ch,lst in hum.items():
    hs=''.join(a for _,a in lst)
    sc=[(al.score(hs,s),k) for k,s in tth.items()]
    sc.sort(reverse=True); print(ch,len(hs),sc[:2])
    best[ch]=sc[0][1]
NAMED = {('l', 'Nqo12'): 'K385 H241 K216 E132', ('r', 'Nqo13'): 'K235 K204 E123 E377', ('i', 'Nqo14'): 'K186 K216', ('s', 'Nqo8'): 'E213 E163', ('k', 'Nqo11'): 'E67'}
for (ch, nm), L in NAMED.items():
    a = al.align(tth[best[ch]], ''.join(x for _, x in hum[ch]))[0]; nums = [n for n, _ in hum[ch]]; m = {}
    for (t0, t1), (h0, h1) in zip(*a.aligned):
        for k in range(t1 - t0): m[t0 + k + 1] = (nums[h0 + k], hum[ch][h0 + k][1])
    for r in L.split():
        h = m.get(int(r[1:])); print(nm, r, '->', ch, (h[1] + str(h[0])) if h else None, 'same residue' if h and h[1] == r[0] else 'DIFFERENT')
