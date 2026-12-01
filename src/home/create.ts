import { api } from '../lib/api';
import { clonePage, newDoc } from '../lib/elements';
import { navigate } from '../lib/router';
import type { Template } from '../lib/types';

export async function createBlank(width: number, height: number, title = 'Untitled design') {
  const design = await api.createDesign({ title, width, height, doc: newDoc() });
  navigate(`/design/${design.id}`);
}

export async function createFromTemplate(t: Template) {
  const design = await api.createDesign({
    title: t.title,
    width: t.width,
    height: t.height,
    doc: { version: 1, pages: t.doc.pages.map(clonePage) },
  });
  navigate(`/design/${design.id}`);
}
