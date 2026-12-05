import { Image, FileText, Film, Headphones, Palette, PenLine, Code2, Table2, BriefcaseBusiness, Shapes } from 'lucide-react';
import type { IndustryPillarId } from '@/data/industry-pillars';
const icons = { 'images-design': Image, 'pdf-docs': FileText, 'video-audio': Film, audio: Headphones, design: Palette, writing: PenLine, 'dev-data': Code2, data: Table2, 'finance-biz': BriefcaseBusiness, utilities: Shapes };
export function CategoryIcon({ id, size = 22 }: { id: IndustryPillarId; size?: number }) { const Icon = icons[id]; return <Icon size={size} strokeWidth={1.7} />; }
