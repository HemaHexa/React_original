from pathlib import Path
import fitz

source = Path("attached_assets/31340YAV1_1789541336776.pdf")
output_dir = Path(".agents/outputs/31340YAV1")
output_dir.mkdir(parents=True, exist_ok=True)

document = fitz.open(source)
for index in range(min(2, document.page_count)):
    page = document[index]
    pixmap = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
    pixmap.save(output_dir / f"page-{index + 1}.png")

print(f"Rendered {min(2, document.page_count)} of {document.page_count} pages to {output_dir}")