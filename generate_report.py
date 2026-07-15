import os
import re
import base64
import json
import urllib.request
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

# Configuration des couleurs professionnelles
COLOR_PRIMARY_HEX = "1B365D"     # Bleu Marine profond
COLOR_SECONDARY_HEX = "2E5B88"   # Bleu Acier
COLOR_TEXT_HEX = "333333"        # Gris foncé
COLOR_BG_LIGHT_HEX = "F4F6F9"    # Gris très clair / bleuâtre
COLOR_BORDER_HEX = "CCCCCC"      # Gris clair pour bordures

def set_cell_background(cell, color_hex):
    """Applique une couleur d'arrière-plan à une cellule de tableau."""
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(r'<w:shd {} w:fill="{}"/>'.format(nsdecls('w'), color_hex))
    tcPr.append(shd)

def set_paragraph_background(p, color_hex):
    """Applique une couleur d'arrière-plan à un paragraphe."""
    pPr = p._p.get_or_add_pPr()
    shd = parse_xml(r'<w:shd {} w:fill="{}"/>'.format(nsdecls('w'), color_hex))
    pPr.append(shd)

def set_paragraph_borders(p):
    """Ajoute une bordure gauche grise épaisse (style bloc de code)."""
    pPr = p._p.get_or_add_pPr()
    borders = parse_xml(
        r'<w:pBdr {}><w:left w:val="single" w:sz="24" w:space="8" w:color="CCCCCC"/></w:pBdr>'.format(nsdecls('w'))
    )
    pPr.append(borders)

def add_formatted_text(paragraph, text):
    """Analyse le texte pour appliquer le gras, l'italique et le code en ligne."""
    pattern = re.compile(r'(\*\*.*?\*\*|\*.*?\*|`.*?`)')
    parts = pattern.split(text)
    for part in parts:
        if part.startswith('**') and part.endswith('**'):
            run = paragraph.add_run(part[2:-2])
            run.bold = True
        elif part.startswith('*') and part.endswith('*'):
            run = paragraph.add_run(part[1:-1])
            run.italic = True
        elif part.startswith('`') and part.endswith('`'):
            run = paragraph.add_run(part[1:-1])
            run.font.name = 'Courier New'
            run.font.size = Pt(9.5)
            rPr = run._r.get_or_add_rPr()
            shd = parse_xml(r'<w:shd {} w:fill="F0F0F0"/>'.format(nsdecls('w')))
            rPr.append(shd)
        else:
            paragraph.add_run(part)

def download_mermaid_diagram(code, filename):
    """Télécharge le diagramme Mermaid sous forme d'image PNG."""
    json_obj = {
        "code": code,
        "mermaid": {
            "theme": "default",
            "themeVariables": {
                "background": "#FFFFFF",
                "primaryColor": "#1B365D",
                "secondaryColor": "#2E5B88"
            }
        }
    }
    json_str = json.dumps(json_obj)
    b64_str = base64.urlsafe_b64encode(json_str.encode('utf-8')).decode('utf-8')
    url = f"https://mermaid.ink/img/{b64_str}"
    
    os.makedirs('assets', exist_ok=True)
    filepath = os.path.join('assets', filename)
    
    print(f"Téléchargement du diagramme : {filename} ...")
    try:
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
        )
        with urllib.request.urlopen(req) as response:
            with open(filepath, 'wb') as f:
                f.write(response.read())
        print(f"-> Succès ! {os.path.getsize(filepath)} octets")
        return filepath
    except Exception as e:
        print(f"-> Échec du téléchargement pour {filename} : {e}")
        return None

def process_markdown_and_diagrams(md_path):
    """Lit le Markdown, télécharge les diagrammes Mermaid et met à jour le fichier."""
    with open(md_path, 'r', encoding='utf-8') as f:
        content = f.read()
        
    # Pattern pour trouver les blocs Mermaid
    pattern = re.compile(r'```mermaid\n(.*?)\n```', re.DOTALL)
    blocks = pattern.findall(content)
    
    # Mapping des noms de fichiers pour les 11 diagrammes
    diagram_names = [
        "diagramme_use_case.png",
        "diagramme_classes.png",
        "diagramme_composants.png",
        "diagramme_deploiement.png",
        "diagramme_paquets.png",
        "diagramme_sequence_inscription.png",
        "diagramme_sequence_2fa.png",
        "diagramme_sequence_upload.png",
        "diagramme_sequence_websocket.png",
        "diagramme_activite.png",
        "diagramme_etat_transition.png"
    ]
    
    updated_content = content
    for idx, block in enumerate(blocks):
        if idx < len(diagram_names):
            filename = diagram_names[idx]
            download_mermaid_diagram(block, filename)
            
            # Remplacement dans le Markdown par l'image correspondante
            old_block = f"```mermaid\n{block}\n```"
            new_image_md = f"![Diagramme UML {idx+1}](../../assets/{filename})"
            updated_content = updated_content.replace(old_block, new_image_md)
            
    # Écriture du Markdown mis à jour
    with open(md_path, 'w', encoding='utf-8') as f:
        f.write(updated_content)
    print("Fichier Markdown mis à jour avec les images des diagrammes.")

def generate_professional_docx(md_path, docx_path):
    doc = Document()
    
    # Configuration des marges de page (2.5 cm partout)
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        
    # Styles par défaut
    style_normal = doc.styles['Normal']
    style_normal.font.name = 'Calibri'
    style_normal.font.size = Pt(11)
    style_normal.font.color.rgb = RGBColor(0x33, 0x33, 0x33)
    
    # ==========================================
    # PAGE DE GARDE PROFESSIONNELLE (STUNNING)
    # ==========================================
    
    # Espace avant le bandeau de titre
    doc.add_paragraph().paragraph_format.space_before = Pt(40)
    
    # Bandeau de titre principal (Tableau 1 cellule avec arrière-plan de couleur)
    title_table = doc.add_table(rows=1, cols=1)
    title_table.autofit = False
    title_table.columns[0].width = Inches(6.5)
    
    cell = title_table.cell(0, 0)
    set_cell_background(cell, COLOR_PRIMARY_HEX)
    cell.width = Inches(6.5)
    
    # Marges internes de la cellule (padding)
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(r'<w:tcMar {}><w:top w:w="360" w:type="dxa"/><w:bottom w:w="360" w:type="dxa"/><w:left w:w="288" w:type="dxa"/><w:right w:w="288" w:type="dxa"/></w:tcMar>'.format(nsdecls('w')))
    tcPr.append(tcMar)
    
    p_title = cell.paragraphs[0]
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_title = p_title.add_run("RAPPORT TECHNIQUE FINAL")
    run_title.font.size = Pt(24)
    run_title.font.color.rgb = RGBColor(255, 255, 255)
    run_title.bold = True
    
    p_subtitle = cell.add_paragraph()
    p_subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_subtitle.paragraph_format.space_before = Pt(6)
    run_sub = p_subtitle.add_run("CONCEPTION, ARCHITECTURE ET SÉCURISATION DE SAUCCISAPP")
    run_sub.font.size = Pt(14)
    run_sub.font.color.rgb = RGBColor(240, 240, 240)
    run_sub.bold = True
    
    # Espace sous le bandeau
    doc.add_paragraph().paragraph_format.space_after = Pt(24)
    
    # Présentation du projet
    p_desc = doc.add_paragraph()
    p_desc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_desc.paragraph_format.space_after = Pt(48)
    run_desc = p_desc.add_run("Projet de Fin d'Études — Diplôme d'Ingénieur en Génie Logiciel\nPlateforme Sociale Hybride Inspirée d'Instagram et de Discord")
    run_desc.italic = True
    run_desc.font.size = Pt(12)
    run_desc.font.color.rgb = RGBColor(0x55, 0x55, 0x55)
    
    # Ligne de séparation élégante
    p_sep = doc.add_paragraph()
    p_sep.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sep.paragraph_format.space_after = Pt(48)
    run_sep = p_sep.add_run("―" * 30)
    run_sep.font.color.rgb = RGBColor(0xAA, 0xAA, 0xAA)
    
    # Bloc de métadonnées (Tableau élégant sans bordures)
    meta_table = doc.add_table(rows=4, cols=2)
    meta_table.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta_table.autofit = False
    meta_table.columns[0].width = Inches(3.0)
    meta_table.columns[1].width = Inches(3.5)
    
    metadata = [
        ("Organisme d'accueil :", "Département de Recherche et Développement Logiciel"),
        ("Présenté par :", "[Nom de l'Étudiant à compléter]"),
        ("Encadrants :", "[Nom de l'Encadrant Académique]\n[Nom du Tuteur Professionnel]"),
        ("Date de soutenance :", "Juillet 2026")
    ]
    
    for idx, (label, val) in enumerate(metadata):
        row = meta_table.rows[idx]
        
        # Label (colonne gauche)
        cell_lbl = row.cells[0]
        p_lbl = cell_lbl.paragraphs[0]
        p_lbl.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p_lbl.paragraph_format.space_after = Pt(6)
        run_lbl = p_lbl.add_run(label)
        run_lbl.bold = True
        run_lbl.font.color.rgb = RGBColor(0x2E, 0x5B, 0x88)
        
        # Valeur (colonne droite)
        cell_val = row.cells[1]
        p_val = cell_val.paragraphs[0]
        p_val.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_val.paragraph_format.space_after = Pt(6)
        p_val.add_run(val)
        
    doc.add_page_break()
    
    # ==========================================
    # TRAITEMENT DU CONTENU MARKDOWN
    # ==========================================
    with open(md_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
        
    in_code_block = False
    code_lines = []
    table_lines = []
    
    # Sauter les premières lignes de métadonnées jusqu'à la table des matières
    line_idx = 0
    while line_idx < len(lines):
        line = lines[line_idx].strip()
        line_idx += 1
        if line.startswith('## TABLE DES MATIÈRES') or line.startswith('1. **PARTIE I'):
            line_idx -= 1
            break
            
    # Lecture et rendu du document
    while line_idx < len(lines):
        line = lines[line_idx]
        line_idx += 1
        stripped = line.strip()
        
        # Gestion des blocs de code
        if stripped.startswith('```'):
            if in_code_block:
                in_code_block = False
                p = doc.add_paragraph()
                p.paragraph_format.space_before = Pt(8)
                p.paragraph_format.space_after = Pt(8)
                set_paragraph_background(p, 'F5F5F5')
                set_paragraph_borders(p)
                
                code_text = '\n'.join(code_lines)
                run = p.add_run(code_text)
                run.font.name = 'Courier New'
                run.font.size = Pt(9.0)
                run.font.color.rgb = RGBColor(0x44, 0x44, 0x44)
                code_lines = []
            else:
                in_code_block = True
            continue
            
        if in_code_block:
            code_lines.append(line.rstrip('\n'))
            continue
            
        # Gestion des tableaux
        if stripped.startswith('|'):
            table_lines.append(stripped)
            continue
        elif table_lines:
            render_table(doc, table_lines)
            table_lines = []
            
        if not stripped:
            continue
            
        # Gestion des titres (Headings)
        if stripped.startswith('# '):
            doc.add_page_break()
            p = doc.add_heading(level=1)
            p.paragraph_format.space_before = Pt(18)
            p.paragraph_format.space_after = Pt(12)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(stripped[2:])
            run.font.size = Pt(18)
            run.font.color.rgb = RGBColor(0x1B, 0x36, 0x5D)
            run.bold = True
            continue
            
        elif stripped.startswith('## '):
            doc.add_page_break()
            p = doc.add_heading(level=2)
            p.paragraph_format.space_before = Pt(16)
            p.paragraph_format.space_after = Pt(10)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(stripped[3:])
            run.font.size = Pt(14)
            run.font.color.rgb = RGBColor(0x2E, 0x5B, 0x88)
            run.bold = True
            continue
            
        elif stripped.startswith('### '):
            p = doc.add_heading(level=3)
            p.paragraph_format.space_before = Pt(12)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(stripped[4:])
            run.font.size = Pt(12)
            run.font.color.rgb = RGBColor(0x44, 0x44, 0x44)
            run.bold = True
            continue
            
        elif stripped.startswith('#### '):
            p = doc.add_heading(level=4)
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(stripped[5:])
            run.font.size = Pt(11)
            run.font.color.rgb = RGBColor(0x55, 0x55, 0x55)
            run.bold = True
            run.italic = True
            continue
            
        # Gestion des images (diagrammes et maquettes)
        img_match = re.match(r'^!\[(.*?)\]\((.*?)\)$', stripped)
        if img_match:
            alt_text = img_match.group(1)
            img_path_str = img_match.group(2)
            
            # Résolution du chemin d'accès
            filename = os.path.basename(img_path_str)
            resolved_path = os.path.join(os.getcwd(), 'assets', filename)
            
            if os.path.exists(resolved_path):
                p_img = doc.add_paragraph()
                p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_img.paragraph_format.space_before = Pt(12)
                p_img.paragraph_format.space_after = Pt(12)
                p_img.add_run().add_picture(resolved_path, width=Inches(5.8))
            continue
            
        # Gestion des listes à puces
        ul_match = re.match(r'^(\s*)[-\*+]\s+(.*)$', line)
        if ul_match:
            content = ul_match.group(2)
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_after = Pt(3)
            add_formatted_text(p, content)
            continue
            
        # Gestion des listes numérotées
        ol_match = re.match(r'^(\s*)\d+\.\s+(.*)$', line)
        if ol_match:
            content = ol_match.group(2)
            p = doc.add_paragraph(style='List Number')
            p.paragraph_format.space_after = Pt(3)
            add_formatted_text(p, content)
            continue
            
        # Paragraphe standard
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.line_spacing = 1.15
        add_formatted_text(p, stripped)
        
    doc.save(docx_path)
    print(f"Rapport Word généré avec succès : {docx_path}")

def render_table(doc, table_lines):
    rows_data = []
    for line in table_lines:
        cells = [c.strip() for c in line.split('|')[1:-1]]
        if all(re.match(r'^:?-+:?$', c) for c in cells):
            continue
        rows_data.append(cells)
    
    if not rows_data:
        return
    
    num_cols = max(len(r) for r in rows_data)
    table = doc.add_table(rows=len(rows_data), cols=num_cols)
    table.style = 'Table Grid'
    
    for r_idx, row_cells in enumerate(rows_data):
        row = table.rows[r_idx]
        for c_idx, cell_text in enumerate(row_cells):
            if c_idx < len(row.cells):
                cell = row.cells[c_idx]
                p = cell.paragraphs[0]
                p.paragraph_format.space_before = Pt(4)
                p.paragraph_format.space_after = Pt(4)
                add_formatted_text(p, cell_text)
                
                if r_idx == 0:
                    set_paragraph_background(p, COLOR_PRIMARY_HEX)
                    for run in p.runs:
                        run.font.color.rgb = RGBColor(255, 255, 255)
                        run.bold = True

if __name__ == '__main__':
    md_file = os.path.join('Docs', 'Rapport', 'RAPPORT_TECHNIQUE_FINAL.md')
    docx_file = os.path.join('Docs', 'Rapport', 'RAPPORT_TECHNIQUE_FINAL.docx')
    
    # Étape 1 : Télécharger les diagrammes et mettre à jour le Markdown
    process_markdown_and_diagrams(md_file)
    
    # Étape 2 : Générer le document Word professionnel
    generate_professional_docx(md_file, docx_file)
