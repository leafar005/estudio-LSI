const DOCS = [
  {
    "name": "Intermediarios y DSA",
    "file": "[2024-2025] 2. Intermediarios y DSA 1h - copia.pdf",
    "pages": 18,
    "desc": "Curso 2024/25 · Intermediarios, exenciones y obligaciones por tipo de servicio."
  },
  {
    "name": "Protección de datos",
    "file": "[2026-2027] 1. Protección de Datos.pdf",
    "pages": 30,
    "desc": "Curso 2026/27 · Introducción, formato de examen, RGPD y principios."
  },
  {
    "name": "Reglamento de IA",
    "file": "[2026-2027] Reglamento IA.pdf",
    "pages": 29,
    "desc": "Curso 2026/27 · Operadores, riesgos, conformidad y modelos de uso general."
  },
  {
    "name": "Legislación v2025",
    "file": "wuolah-free-0-Preguntas-Legislacion2025.pdf",
    "pages": 12,
    "desc": "60 entradas del Daypo, con correcciones y clave propuesta."
  },
  {
    "name": "Seguridad v2025",
    "file": "wuolah-free-0-Preguntas-Seguridad2025.pdf",
    "pages": 28,
    "desc": "165 entradas del Daypo, con clave propuesta."
  },
  {
    "name": "Apuntes completos",
    "file": "wuolah-free-apuntescompletos.pdf",
    "pages": 45,
    "desc": "Material antiguo de Protección y Seguridad. Útil para conceptos básicos. La normativa histórica no sustituye al RGPD."
  },
  {
    "name": "Exámenes históricos",
    "file": "wuolah-free-EXAMENES.pdf",
    "pages": 8,
    "desc": "Recuerdos de 2001, 2009 y enero de 2013/14. Hay opciones incompletas."
  },
  {
    "name": "Resumen de Seguridad",
    "file": "wuolah-free-LSI-Resumen-todo-Seguridad-Informatica.pdf",
    "pages": 38,
    "desc": "Síntesis temática desde fundamentos hasta denegación de servicio."
  },
  {
    "name": "LSI · Todo",
    "file": "wuolah-free-LSI-Todo.pdf",
    "pages": 53,
    "desc": "Legislación y Seguridad. Algunas secciones reaparecen en el resumen técnico."
  },
  {
    "name": "Auditoría informática",
    "file": "wuolah-free-preguntasdeexamen.pdf",
    "pages": 5,
    "desc": "Otra materia afín. Se incluyen ejercicios seleccionados solo en el archivo."
  },
  {
    "name": "Examen LSI 2022",
    "file": "wuolah-free-Preguntasexamen2022LSI.pdf",
    "pages": 6,
    "desc": "Recuerdos de examen con huecos y números repetidos. Se han reconstruido los conceptos."
  },
  {
    "name": "Apuntes de Seguridad",
    "file": "wuolah-premium-Apuntes-LSI-Seguridad-Informatica.pdf",
    "pages": 26,
    "desc": "Ampliaciones y referencias a exámenes, incluidas las de junio de 2016."
  },
  {
    "name": "Recopilación de Legislación",
    "file": "wuolah-premium-FINAL-legislacionRecopilacion.pdf",
    "pages": 44,
    "desc": "82 preguntas. Las primeras 60 coinciden con el Daypo y las otras 22 se atribuyen a 2023 y 2024."
  }
];
const LINKS = [
  [
    "RGPD · Reglamento 2016/679",
    "https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807"
  ],
  [
    "LOPDGDD · Ley Orgánica 3/2018",
    "https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673"
  ],
  [
    "Reglamento de IA · 2024/1689",
    "https://www.boe.es/buscar/doc.php?id=DOUE-L-2024-81079"
  ],
  [
    "Comisión Europea · Calendario de IA",
    "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai"
  ],
  [
    "DSA · Reglamento 2022/2065",
    "https://eur-lex.europa.eu/eli/reg/2022/2065/oj/spa"
  ],
  [
    "DMA · Reglamento 2022/1925",
    "https://www.boe.es/buscar/doc.php?id=DOUE-L-2022-81470"
  ],
  [
    "LSSI · Ley 34/2002",
    "https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758"
  ],
  [
    "Código Civil · Arts. 1262 y 1902",
    "https://www.boe.es/buscar/act.php?id=BOE-A-1889-4763"
  ],
  [
    "eIDAS · Reglamento 910/2014",
    "https://eur-lex.europa.eu/eli/reg/2014/910/oj/spa"
  ],
  [
    "NIST · NVD",
    "https://nvd.nist.gov/"
  ],
  [
    "MITRE · CWE",
    "https://cwe.mitre.org/"
  ],
  [
    "OWASP Top 10 · 2021",
    "https://owasp.org/Top10/2021/"
  ],
  [
    "OWASP Top 10 · 2025",
    "https://owasp.org/Top10/2025/"
  ],
  [
    "IANA · Puertos registrados",
    "https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml"
  ],
  [
    "NIST · AES",
    "https://csrc.nist.gov/pubs/fips/197/final"
  ],
  [
    "Manual de iptables",
    "https://man7.org/linux/man-pages/man8/iptables.8.html"
  ],
  [
    "Extensiones de iptables",
    "https://man7.org/linux/man-pages/man8/iptables-extensions.8.html"
  ],
  [
    "Manual de systemctl",
    "https://www.freedesktop.org/software/systemd/man/latest/systemctl.html"
  ],
  [
    "DHCP · RFC 2131",
    "https://www.rfc-editor.org/rfc/rfc2131.html"
  ],
  [
    "DNSSEC · RFC 4033",
    "https://www.rfc-editor.org/rfc/rfc4033.html"
  ],
  [
    "SSH · RFC 4253",
    "https://www.rfc-editor.org/rfc/rfc4253.html"
  ],
  [
    "NDP · RFC 4861",
    "https://www.rfc-editor.org/rfc/rfc4861.html"
  ],
  [
    "Syslog · RFC 5424",
    "https://www.rfc-editor.org/rfc/rfc5424.html"
  ],
  [
    "HSTS · RFC 6797",
    "https://www.rfc-editor.org/rfc/rfc6797.html"
  ],
  [
    "DNS sobre TLS · RFC 7858",
    "https://www.rfc-editor.org/rfc/rfc7858.html"
  ],
  [
    "Identidad TLS · RFC 9525",
    "https://www.rfc-editor.org/rfc/rfc9525.html"
  ]
];
LINKS.push(['NoMachine · Puerto NX','https://knowledgebase.nomachine.com/DT11R00174'],['NTP · Reloj local','https://www.ntp.org/documentation/drivers/driver1/'],['DNS · RFC 1035','https://www.ietf.org/rfc/rfc1035.txt']);
const DAYPO = ["https://www.daypo.com/lsi-legislacion-v2025.html","https://www.daypo.com/lsi-seguridad-v2025.html"];
