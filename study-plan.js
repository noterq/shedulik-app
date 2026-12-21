// Учебный план 10.05.04 ИАСБ (Специализация №2, набор 2026, 6 курсов / 11 семестров)
const StudyPlan = (() => {
  const PROGRAM = {
    code: "10.05.04",
    title: "Информационно-аналитические системы безопасности",
    spec: "Специализация № 2: Информационная безопасность финансовых и экономических структур",
    uni: "МГУ им. адмирала Г. И. Невельского · ФИЦТ (Кафедра ИБ)",
    meta: ["Специалитет · очная", "Набор 2026", "5.5 лет (11 семестров)", "Специалист по защите информации"],
    abNote: "Семестры 1–9 нумеруются цифрами, 10-й обозначается буквой «A» (весна 5 курса), 11-й — буквой «B» (осень–зима 6 курса: преддипломная практика, госэкзамен и защита ВКР).",
    glossary: [
      ["з.е.", "Зачётная единица — показатель трудоёмкости. 1 з.е. = 36 академических часов."],
      ["КП / КР", "Курсовой проект / Курсовая работа с защитой в конце семестра."],
      ["РГР", "Расчётно-графическая работа — большое индивидуальное задание с расчётами или кодом."],
      ["Контр. раб. / Реферат", "Обязательные письменные работы в семестре для допуска к зачёту или экзамену."],
      ["ФТД", "Факультативные дисциплины (дополнительные предметы по желанию)."]
    ],
    careers: [
      ["Специалист по ИБ (Security Engineer, SOC, Pentester)", "Защита сетей, серверов и инфраструктуры компаний, расследование кибератак."],
      ["Антифрод-аналитик (Anti-fraud)", "Выявление мошеннических транзакций и защита платёжных систем в банках и финтехе."],
      ["Финансовый мониторинг и комплаенс (ПОД/ФТ)", "Финансовые расследования, службы безопасности банков и Росфинмониторинг."],
      ["Data Analyst / Data Scientist", "Работа с большими данными (Big Data), нейросетями и моделями поиска аномалий."]
    ],
    courses: [
      {
        course: 1,
        label: "1 курс",
        semesters: [
          {
            code: "1",
            title: "1 семестр",
            season: "Осень",
            items: [
              { n: "1", name: "Математический анализ", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Физические основы информационной безопасности", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "3", name: "Информационные технологии", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "4", name: "Введение в специальность", ctrl: "exam", works: "Экзамен, Реферат", vol: "3 з.е. (108 ч)" },
              { n: "5", name: "Алгебра и геометрия", ctrl: "diff", works: "Зачёт с оценкой, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "6", name: "Иностранный язык", ctrl: "diff", works: "Зачёт с оценкой", vol: "3 з.е. (108 ч)" },
              { n: "7", name: "История России", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Основы Российской государственности", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "9", name: "Безопасность жизнедеятельности (БЖД)", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "10", name: "Физическая культура и спорт", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" }
            ]
          },
          {
            code: "2",
            title: "2 семестр",
            season: "Весна + летняя практика",
            items: [
              { n: "1", name: "Математический анализ", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Алгебра и геометрия", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "3", name: "Физические основы информационной безопасности", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "5 з.е. (180 ч)" },
              { n: "4", name: "Иностранный язык", ctrl: "exam", works: "Экзамен", vol: "4 з.е. (144 ч)" },
              { n: "5", name: "Языки программирования", ctrl: "diff", works: "Зачёт с оценкой, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "6", name: "История России", ctrl: "diff", works: "Зачёт с оценкой", vol: "2 з.е. (72 ч)" },
              { n: "7", name: "Безопасность жизнедеятельности (БЖД)", ctrl: "diff", works: "Зачёт с оценкой", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Дискретная математика и криптология", ctrl: "credit", works: "Зачёт, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "9", name: "Философия", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "10", name: "Элективные дисциплины по физкультуре и спорту (ОФП / игры / плавание)", ctrl: "credit", works: "Зачёт", vol: "—" },
              { n: "Пр.", name: "Учебная практика: Ознакомительная практика (летом, 2 недели)", ctrl: "practice", works: "Зачёт с оценкой", vol: "3 з.е. (108 ч)" }
            ]
          }
        ]
      },
      {
        course: 2,
        label: "2 курс",
        semesters: [
          {
            code: "3",
            title: "3 семестр",
            season: "Осень",
            items: [
              { n: "1", name: "Математический анализ", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Физические основы информационной безопасности", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "5 з.е. (180 ч)" },
              { n: "3", name: "Языки программирования", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "4", name: "Дискретная математика и криптология", ctrl: "exam", works: "Экзамен, РГР", vol: "3 з.е. (108 ч)" },
              { n: "5", name: "Безопасность компьютерных сетей", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "6", name: "Экономика", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "7", name: "Риторика и академическое письмо", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Основы проектной деятельности", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "9", name: "Профессиональный английский язык", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "10", name: "Элективные дисциплины по физкультуре и спорту", ctrl: "credit", works: "Зачёт", vol: "—" }
            ]
          },
          {
            code: "4",
            title: "4 семестр",
            season: "Весна + летняя практика",
            items: [
              { n: "1", name: "Математический анализ (завершающий семестр)", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Основы информационной безопасности", ctrl: "exam", works: "Экзамен, Реферат", vol: "4 з.е. (144 ч)" },
              { n: "3", name: "Технологии и методы программирования", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "4", name: "Операционные системы", ctrl: "exam", works: "Экзамен, Реферат", vol: "4 з.е. (144 ч)" },
              { n: "5", name: "Методология и организация информационно-аналитической деятельности", ctrl: "diff", works: "Зачёт с оценкой, Реферат", vol: "3 з.е. (108 ч)" },
              { n: "6", name: "Теория вероятностей и математическая статистика", ctrl: "credit", works: "Зачёт, Контр. раб.", vol: "2 з.е. (72 ч)" },
              { n: "7", name: "Правоведение", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "История транспорта России", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "9", name: "Основы проектной деятельности", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "10", name: "Профессиональный английский язык", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "11", name: "Элективные дисциплины по физкультуре и спорту", ctrl: "credit", works: "Зачёт", vol: "—" },
              { n: "Пр.", name: "Учебная практика: Экспериментально-исследовательская (летом, 2 нед.)", ctrl: "practice", works: "Зачёт с оценкой", vol: "3 з.е. (108 ч)" }
            ]
          }
        ]
      },
      {
        course: 3,
        label: "3 курс",
        semesters: [
          {
            code: "5",
            title: "5 семестр",
            season: "Осень",
            items: [
              { n: "1", name: "Теория вероятностей и математическая статистика", ctrl: "exam", courseWork: true, works: "Экзамен, Курсовая работа", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Операционные системы", ctrl: "exam", works: "Экзамен, РГР", vol: "3 з.е. (108 ч)" },
              { n: "3", name: "Налоговая система и налогообложение", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "4", name: "Криптографические протоколы и системы", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "5", name: "Программно-аппаратные средства обеспечения ИБ", ctrl: "diff", works: "Зачёт с оценкой, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "6", name: "По выбору: Средства технической защиты информации ИЛИ Аппаратные средства обеспечения ИБ", ctrl: "diff", works: "Зачёт с оценкой, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "7", name: "Безопасность операционных систем", ctrl: "credit", works: "Зачёт, Реферат", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Методология и организация финансового мониторинга", ctrl: "credit", works: "Зачёт, Реферат", vol: "3 з.е. (108 ч)" },
              { n: "9", name: "Основы проектной деятельности", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "10", name: "Профессиональный английский язык", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "11", name: "Элективные дисциплины по физкультуре и спорту", ctrl: "credit", works: "Зачёт", vol: "—" }
            ]
          },
          {
            code: "6",
            title: "6 семестр",
            season: "Весна + летняя практика",
            items: [
              { n: "1", name: "Численные методы", ctrl: "exam", courseWork: true, works: "Экзамен, Курсовая работа", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Безопасность операционных систем", ctrl: "exam", works: "Экзамен, Реферат", vol: "3 з.е. (108 ч)" },
              { n: "3", name: "Принципы построения, проектирования и эксплуатации ИАС", ctrl: "exam", works: "Экзамен", vol: "3 з.е. (108 ч)" },
              { n: "4", name: "Программно-аппаратные средства обеспечения ИБ", ctrl: "exam", works: "Экзамен, РГР", vol: "4 з.е. (144 ч)" },
              { n: "5", name: "Методология и организация финансового мониторинга", ctrl: "exam", works: "Экзамен, РГР", vol: "4 з.е. (144 ч)" },
              { n: "6", name: "Методы анализа данных", ctrl: "diff", works: "Зачёт с оценкой, РГР", vol: "2 з.е. (72 ч)" },
              { n: "7", name: "Основы проектной деятельности", ctrl: "diff", works: "Зачёт с оценкой", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Формализованные модели и методы решения аналитических задач", ctrl: "credit", works: "Зачёт, Реферат", vol: "3 з.е. (108 ч)" },
              { n: "9", name: "Профессиональный английский язык", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "ФТД", name: "Факультатив: Инженерная защита", ctrl: "ftd", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "Пр.", name: "Производственная практика: Эксплуатационная практика (летом, 2 недели)", ctrl: "practice", works: "Зачёт с оценкой", vol: "3 з.е. (108 ч)" }
            ]
          }
        ]
      },
      {
        course: 4,
        label: "4 курс",
        semesters: [
          {
            code: "7",
            title: "7 семестр",
            season: "Осень",
            items: [
              { n: "1", name: "Базы данных и экспертные системы", ctrl: "exam", courseWork: true, works: "Экзамен, Курсовой проект", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Безопасность информационно-аналитических систем", ctrl: "exam", works: "Экзамен", vol: "4 з.е. (144 ч)" },
              { n: "3", name: "Методы финансового анализа", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "4", name: "По выбору: Основы построения виртуального инф. пространства предприятия ИЛИ Сетевая инженерия виртуальных инфраструктур", ctrl: "exam", works: "Экзамен, Контр. раб.", vol: "4 з.е. (144 ч)" },
              { n: "5", name: "Методы и средства криптографической защиты информации", ctrl: "diff", works: "Зачёт с оценкой, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "6", name: "Методы оптимизации", ctrl: "credit", works: "Зачёт, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "7", name: "Программирование в 1С", ctrl: "credit", works: "Зачёт, РГР", vol: "3 з.е. (108 ч)" },
              { n: "8", name: "Экономическое обеспечение профессиональной деятельности", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "9", name: "Профессиональный английский язык", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" }
            ]
          },
          {
            code: "8",
            title: "8 семестр",
            season: "Весна + летняя практика",
            items: [
              { n: "1", name: "Методы и средства криптографической защиты информации", ctrl: "exam", works: "Экзамен, РГР", vol: "4 з.е. (144 ч)" },
              { n: "2", name: "Базы данных и экспертные системы", ctrl: "exam", works: "Экзамен, РГР", vol: "4 з.е. (144 ч)" },
              { n: "3", name: "Программирование в 1С", ctrl: "exam", works: "Экзамен, РГР", vol: "4 з.е. (144 ч)" },
              { n: "4", name: "Моделирование информационно-аналитических систем", ctrl: "diff", courseWork: true, works: "Зачёт с оценкой, Курсовая работа", vol: "4 з.е. (144 ч)" },
              { n: "5", name: "Организационное и правовое обеспечение ИБ", ctrl: "diff", works: "Зачёт с оценкой, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "6", name: "Планирование и управление информационной безопасностью", ctrl: "credit", works: "Зачёт, Реферат", vol: "3 з.е. (108 ч)" },
              { n: "7", name: "Теория информации и кодирования", ctrl: "credit", works: "Зачёт, РГР", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Основы научных исследований", ctrl: "credit", works: "Зачёт, Реферат", vol: "2 з.е. (72 ч)" },
              { n: "9", name: "Профессиональный английский язык", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "Пр.", name: "Производственная практика: Конструкторская практика (летом, 2 недели)", ctrl: "practice", works: "Зачёт с оценкой", vol: "3 з.е. (108 ч)" }
            ]
          }
        ]
      },
      {
        course: 5,
        label: "5 курс",
        semesters: [
          {
            code: "9",
            title: "9 семестр",
            season: "Осень",
            items: [
              { n: "1", name: "Профессиональный английский язык", ctrl: "exam", works: "Экзамен", vol: "3 з.е. (108 ч)" },
              { n: "2", name: "Основы обработки данных больших объемов (Big Data)", ctrl: "exam", works: "Экзамен", vol: "4 з.е. (144 ч)" },
              { n: "3", name: "Планирование и управление информационной безопасностью", ctrl: "exam", works: "Экзамен, Реферат", vol: "4 з.е. (144 ч)" },
              { n: "4", name: "Надежность программного обеспечения", ctrl: "exam", courseWork: true, works: "Экзамен, Курсовая работа", vol: "4 з.е. (144 ч)" },
              { n: "5", name: "По выбору: Безопасность электронного документооборота ИЛИ Организация электронного документооборота", ctrl: "exam", works: "Экзамен, Реферат", vol: "4 з.е. (144 ч)" },
              { n: "6", name: "Правовое обеспечение профессиональной деятельности", ctrl: "diff", works: "Зачёт с оценкой", vol: "2 з.е. (72 ч)" },
              { n: "7", name: "Обучение по прецедентам (машинное обучение)", ctrl: "diff", works: "Зачёт с оценкой, Реферат", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Распределённые информационно-аналитические системы", ctrl: "credit", works: "Зачёт, Контр. раб.", vol: "2 з.е. (72 ч)" },
              { n: "9", name: "Анализ типологий финансовых махинаций", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "10", name: "Безопасность информационных технологий", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" }
            ]
          },
          {
            code: "A",
            title: "10 семестр (A)",
            season: "Весна + практика",
            items: [
              { n: "1", name: "Правовое обеспечение профессиональной деятельности", ctrl: "exam", works: "Экзамен", vol: "3 з.е. (108 ч)" },
              { n: "2", name: "Нейронные сети", ctrl: "exam", works: "Экзамен, РГР", vol: "3 з.е. (108 ч)" },
              { n: "3", name: "Безопасность информационных технологий", ctrl: "exam", works: "Экзамен, РГР", vol: "3 з.е. (108 ч)" },
              { n: "4", name: "По выбору 1: Проектирование хранилищ данных ИЛИ Экономические аспекты ИБ", ctrl: "exam", courseWork: true, works: "Экзамен, Курсовой проект", vol: "5 з.е. (180 ч)" },
              { n: "5", name: "По выбору 2: Современные платежные системы и их безопасность ИЛИ Защищённые интернет технологии", ctrl: "exam", works: "Экзамен, Реферат", vol: "4 з.е. (144 ч)" },
              { n: "6", name: "Международная и национальная система ПОД/ФТ (противодействие отмыванию денег и финансированию терроризма)", ctrl: "diff", works: "Зачёт с оценкой, Контр. раб.", vol: "3 з.е. (108 ч)" },
              { n: "7", name: "Основы финансового расследования", ctrl: "diff", works: "Зачёт с оценкой", vol: "2 з.е. (72 ч)" },
              { n: "8", name: "Технологии интеллектуальной обработки и анализа текстовых и мультимедийных данных", ctrl: "credit", works: "Зачёт, РГР", vol: "3 з.е. (108 ч)" },
              { n: "9", name: "Автоматизированные технологии обработки больших информационных потоков", ctrl: "credit", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "ФТД", name: "Факультатив: Защита персональных данных", ctrl: "ftd", works: "Зачёт", vol: "2 з.е. (72 ч)" },
              { n: "Пр.", name: "Производственная практика: Научно-исследовательская работа (2 недели)", ctrl: "practice", works: "Зачёт с оценкой", vol: "3 з.е. (108 ч)" }
            ]
          }
        ]
      },
      {
        course: 6,
        label: "6 курс",
        semesters: [
          {
            code: "B",
            title: "11 семестр (B)",
            season: "Выпускной · осень–зима",
            items: [
              { n: "1", name: "Преддипломная практика (14 недель, сентябрь–декабрь)", ctrl: "practice", works: "Зачёт с оценкой", vol: "21 з.е. (756 ч)" },
              { n: "2", name: "Подготовка к сдаче и сдача государственного экзамена (2 недели)", ctrl: "final", works: "Гос. экзамен", vol: "3 з.е. (108 ч)" },
              { n: "3", name: "Подготовка и защита выпускной квалификационной работы / диплома (4 недели)", ctrl: "final", works: "Защита ВКР", vol: "6 з.е. (216 ч)" }
            ]
          }
        ]
      }
    ]
  };

  let activeCourse = 1;
  let activeFilter = "all";
  let searchQuery = "";

  function badgeMeta(item) {
    if (item.ctrl === "final") return { label: item.works, cls: "plan-badge-final" };
    if (item.ctrl === "practice") return { label: "Практика", cls: "plan-badge-practice" };
    if (item.ctrl === "ftd") return { label: "ФТД", cls: "plan-badge-ftd" };
    if (item.ctrl === "exam") return { label: "Экзамен", cls: "plan-badge-exam" };
    if (item.ctrl === "diff") return { label: "Зачёт с оц.", cls: "plan-badge-diff" };
    return { label: "Зачёт", cls: "plan-badge-credit" };
  }

  function matchesFilter(item) {
    if (activeFilter === "exam") return item.ctrl === "exam" || item.ctrl === "final";
    if (activeFilter === "cw") return Boolean(item.courseWork);
    if (activeFilter === "practice") return item.ctrl === "practice" || item.ctrl === "final";
    return true;
  }

  function renderHtml() {
    const q = searchQuery.trim().toLowerCase();
    const esc = typeof escapeHtml === "function"
      ? escapeHtml
      : s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const header = `
      <div class="plan-hero">
        <div class="row" style="align-items:flex-start;">
          <div style="flex:1; min-width:0;">
            <div class="plan-code">${PROGRAM.code} · Специалитет</div>
            <div class="title" style="font-size:16px; margin-top:2px;">${esc(PROGRAM.title)}</div>
          </div>
        </div>
        <div class="meta" style="color:var(--text); margin-top:6px;">${esc(PROGRAM.spec)}</div>
        <div class="meta" style="margin-top:4px;">${esc(PROGRAM.uni)}</div>
        <div class="plan-chips">
          ${PROGRAM.meta.map(m => `<span class="plan-chip">${esc(m)}</span>`).join("")}
        </div>
      </div>

      <details class="card plan-details">
        <summary>Памятка по сокращениям и семестры A / B</summary>
        <div class="plan-details-body">
          <div class="meta" style="color:var(--text); margin-bottom:8px;">${esc(PROGRAM.abNote)}</div>
          ${PROGRAM.glossary.map(([k, v]) => `
            <div class="plan-info-row">
              <strong>${esc(k)}</strong> — ${esc(v)}
            </div>`).join("")}
        </div>
      </details>

      <details class="card plan-details">
        <summary>Кем можно работать после выпуска</summary>
        <div class="plan-details-body">
          ${PROGRAM.careers.map(([role, desc]) => `
            <div class="plan-info-row">
              <strong>${esc(role)}</strong>
              <div class="meta" style="margin-top:2px;">${esc(desc)}</div>
            </div>`).join("")}
        </div>
      </details>

      <input id="plan-search-inp" class="search-box" type="search"
             value="${esc(searchQuery)}"
             placeholder="Поиск предмета по всем 6 курсам (например: нейронные, 1С, крипто)..."
             oninput="StudyPlan.setSearch(this.value)" />

      <div class="pills plan-course-pills">
        <button class="pill ${activeCourse === 0 ? "active" : ""}" onclick="StudyPlan.setCourse(0)">Все</button>
        ${PROGRAM.courses.map(c => `
          <button class="pill ${activeCourse === c.course ? "active" : ""}" onclick="StudyPlan.setCourse(${c.course})">${c.label}</button>
        `).join("")}
      </div>

      <div class="pills plan-filter-pills">
        <button class="pill ${activeFilter === "all" ? "active" : ""}" onclick="StudyPlan.setFilter('all')">Все предметы</button>
        <button class="pill ${activeFilter === "exam" ? "active" : ""}" onclick="StudyPlan.setFilter('exam')">Экзамены</button>
        <button class="pill ${activeFilter === "cw" ? "active" : ""}" onclick="StudyPlan.setFilter('cw')">Курсовые</button>
        <button class="pill ${activeFilter === "practice" ? "active" : ""}" onclick="StudyPlan.setFilter('practice')">Практики и ВКР</button>
      </div>
    `;

    const visibleCourses = (q || activeCourse === 0)
      ? PROGRAM.courses
      : PROGRAM.courses.filter(c => c.course === activeCourse);

    const blocks = [];
    for (const c of visibleCourses) {
      for (const sem of c.semesters) {
        const items = sem.items.filter(it => {
          if (!matchesFilter(it)) return false;
          if (!q) return true;
          return (`${it.name} ${it.works} ${sem.title} ${c.label}`).toLowerCase().includes(q);
        });
        if (!items.length) continue;

        const examCnt = sem.items.filter(x => x.ctrl === "exam" || x.ctrl === "final").length;
        const cwCnt = sem.items.filter(x => x.courseWork).length;
        const statsParts = [];
        if (examCnt) statsParts.push(`Экз: ${examCnt}`);
        if (cwCnt) statsParts.push(`КР/КП: ${cwCnt}`);
        statsParts.push(`Всего: ${sem.items.length}`);

        blocks.push(`
          <div class="card plan-sem-card">
            <div class="plan-sem-head">
              <div>
                <div class="plan-sem-title">${c.label} · ${esc(sem.title)}</div>
                <div class="meta" style="margin-top:1px; font-size:12px;">${esc(sem.season)}</div>
              </div>
              <span class="plan-sem-stats">${statsParts.join(" · ")}</span>
            </div>
            <div class="plan-sem-list">
              ${items.map(it => {
                const b = badgeMeta(it);
                const extraWork = it.works.replace(/^(Экзамен|Зачёт с оценкой|Зачёт)(,\s*)?/i, "").trim();
                return `
                  <div class="plan-item-row">
                    <span class="plan-item-num">${esc(it.n)}</span>
                    <div class="plan-item-main">
                      <div class="plan-item-name">${esc(it.name)}</div>
                      <div class="plan-item-sub">
                        <span class="plan-badge ${b.cls}">${esc(b.label)}</span>
                        ${it.courseWork ? `<span class="plan-badge plan-badge-cw">Курсовая</span>` : ""}
                        ${extraWork && !it.courseWork && it.ctrl !== "final" ? `<span class="plan-item-work">${esc(extraWork)}</span>` : ""}
                        ${it.vol && it.vol !== "—" ? `<span class="plan-item-vol">${esc(it.vol)}</span>` : ""}
                      </div>
                    </div>
                  </div>`;
              }).join("")}
            </div>
          </div>
        `);
      }
    }

    const bodyHtml = blocks.length
      ? blocks.join("")
      : `<div class="card"><div class="meta" style="margin-top:0;">Ничего не найдено по текущему фильтру.</div></div>`;

    return header + bodyHtml;
  }

  function rerender(keepFocus = false) {
    const wrap = document.getElementById("lectures-plan-pane");
    if (!wrap) return;
    let selStart = null;
    if (keepFocus) {
      const inp = document.getElementById("plan-search-inp");
      if (inp && document.activeElement === inp) selStart = inp.selectionStart;
    }
    wrap.innerHTML = renderHtml();
    if (keepFocus && selStart !== null) {
      const inp = document.getElementById("plan-search-inp");
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(selStart, selStart); } catch (_) {}
      }
    }
  }

  function setCourse(course) {
    if (typeof haptic === "function") haptic("select");
    activeCourse = course;
    rerender(false);
  }

  function setFilter(f) {
    if (typeof haptic === "function") haptic("select");
    activeFilter = f;
    rerender(false);
  }

  function setSearch(val) {
    searchQuery = val || "";
    rerender(true);
  }

  return { renderHtml, setCourse, setFilter, setSearch, PROGRAM };
})();
