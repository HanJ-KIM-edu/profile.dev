/**
 * 포트폴리오 콘텐츠 데이터
 * 새 항목을 추가할 때는 이 배열에 객체 하나만 추가하면 된다. (다른 코드 수정 불필요)
 *
 * 필수: id(중복 불가), category('project' | 'paper' | 'supplement'), title, year, tags(1개 이상)
 * 선택: description, link { href: 'http(s) 주소 또는 .pdf/.zip 파일', label }
 */
const PORTFOLIO_DATA = [
  {
    id: 'hcc-chromatin-screening',
    category: 'project',
    title: '간암 크로마틴 조절 드라이버 유전자 스크리닝',
    description: 'ENCODE HepG2 ATAC-seq/ChIP-seq + 환자 scRNA-seq 통합 분석',
    year: 2026,
    tags: ['Bioinformatics', 'Cancer', 'scRNA-seq', 'ATAC-seq', 'ChIP-seq'],
  },
  {
    id: 'ce-thesis',
    category: 'paper',
    title: 'PSIONIC 염색질-전사 통합 파이프라인의 Python 구현과 확장',
    description: '컴퓨터공학과 학부 졸업논문',
    year: 2026,
    tags: ['Computer Engineering', 'Python', 'Chromatin', 'ATAC-seq'],
    link: { href: 'CE_thesis.pdf', label: '📄 PDF 보기' },
  },
  {
    id: 'bio-thesis',
    category: 'paper',
    title: 'Integrated Analysis of Chromatin Accessibility and Transcription in Gastrointestinal Cancer',
    description: '생명공학과 학부 졸업논문',
    year: 2026,
    tags: ['Biotechnology', 'Chromatin', 'Cancer', 'ATAC-seq'],
    link: { href: 'bio_thesis.pdf', label: '📄 PDF 보기' },
  },
  {
    id: 'thesis-supplementary',
    category: 'supplement',
    title: '학부 졸업논문 코드 및 결과',
    description: 'code + result',
    year: 2026,
    tags: ['Python', 'Code'],
    link: { href: 'git_upload.zip', label: '📦 zip 받기' },
  },
];

if (typeof module !== 'undefined' && module.exports) module.exports = PORTFOLIO_DATA;
