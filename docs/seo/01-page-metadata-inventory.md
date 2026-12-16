# SEO 基线 01：页面 metadata 清单（84 内容页 + 3 套 404）

| 项目 | 内容 |
| --- | --- |
| 版本 | v1.1 |
| 日期 | 2026-12-16 |
| 依据 | 决策基线 v2（D01/D02/D03/D05/D07/D17/D18）+ 2026-12-16 SEO 决策 |
| 数据源 | `website/`（参考站，只读）逐页 `<head>` 与 `<h1>` 解析；共 88 个 HTML |
| 目标站 | `https://www.flaiafood.com` |
| 范围 | 28 页 × 3 语种 = 84 个内容页；另 3 套本地化 404（EN/RU/AR） |
| 不含 | `enquiry` 页（按决策移除，询盘并入 `/contact`） |

## 0. 本文档回答什么

1. 84 个内容页逐页的 title、description、H1、canonical、hreflang。
2. 三套本地化 404 的 metadata。
3. 参考站现存缺陷（只记录、不修文案，并标注处理方）。

## 1. 读取与命名约定

- **URL**：按已定结构改为嵌套干净路径（`/products/datem`、`/applications/bakery`、`/blog/xxx`），全部去掉 `.html`；完整规则见 `04-i18n-url-seo-rules.md`。
- **文案口径**：title / description / H1 逐字沿用参考站，仅执行品牌替换 `FALAIYA → Flaia`、`FALAIYA Food Ingredients → Flaia Food Ingredients`、`About FALAIYA → About Flaia`（含 RU `О компании FALAIYA → О компании Flaia`）。**未改写、未压缩、未新增关键词**（D05、D06）。
- **H1 的 ` / `**：参考站 H1 用 `<br>` 或 `<span class="product-full-name">` 直接拼接、源码中无空白，渲染为两行。表中用 ` / ` 表示这个换行点，文字未改动。**新站须保证两行之间有正常空白/换行**（否则会拼成 `CITREMCitric Acid…`，见 §7 缺陷 3）。
- **canonical**：全部自引用、绝对地址、与 URL 列一致；语种根带尾斜杠（`/`、`/ru/`、`/ar/`），其余不带。
- **hreflang 组**：每页 4 条（`en` / `ru` / `ar` / `x-default→en`）。为免 84×4 行重复，表中只写「组 key」，完整绝对地址见附录 A。84 页三语齐备，无缺译。
- **`&`**：表中已解码为 `&`；输出 HTML 时由框架转义。
- **D07 v2（2026-12-16）**：参考站产品与商务数据全部视为已核实，参考站「仅供参考 / 以报价为准」类免责说明全部去掉。已按 `indicative`、`subject to`、`to be confirmed`、`approximate`、`ориентировоч`、`справочн`、`уточня`、`استرشاد`、`تقريب` 等词扫描 88 页的 **title / description / H1 / JSON-LD**，命中 0 处，本清单无需删改（唯一含 `quotation` 的 3 篇博客是内容主题，非免责声明）。正文中的免责措辞见 §7 缺陷 8。

## 2. 英文内容页（根路径，28 页）

| # | 页面 key | URL | Title | Description | H1 | Canonical | hreflang 组 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | https://www.flaiafood.com/ | Food emulsifiers, thoughtfully supplied \| Flaia Food Ingredients | Food emulsifiers, application guidance and ingredient supply from Flaia Food Ingredients. | Food Emulsifiers / for Your Production Needs | https://www.flaiafood.com/ | `/` |
| 2 | `about` | https://www.flaiafood.com/about | About Flaia \| Flaia Food Ingredients | Learn how Flaia coordinates food emulsifier selection, application evaluation and supply support for overseas buyers. | About Flaia | https://www.flaiafood.com/about | `about` |
| 3 | `products` | https://www.flaiafood.com/products | Product directory \| Flaia Food Ingredients | Browse 11 food emulsifier families, including GMS, PGPR, DATEM, SSL, lecithin and sugar esters. | Food Emulsifiers | https://www.flaiafood.com/products | `products` |
| 4 | `products/citrem` | https://www.flaiafood.com/products/citrem | CITREM — Citric Acid Esters of Mono- and Diglycerides \| Flaia Food Ingredients | A citric-acid ester emulsifier for selected emulsified food systems. Product selection starts with the composition, processing conditions and required stability. | CITREM / Citric Acid Esters of Mono- and Diglycerides | https://www.flaiafood.com/products/citrem | `products/citrem` |
| 5 | `products/csl` | https://www.flaiafood.com/products/csl | CSL — Calcium Stearoyl Lactylate \| Flaia Food Ingredients | An emulsifier for selected flour-based and other food formulations. Discuss processing conditions and the desired finished texture when comparing available grades. | CSL / Calcium Stearoyl Lactylate | https://www.flaiafood.com/products/csl | `products/csl` |
| 6 | `products/datem` | https://www.flaiafood.com/products/datem | DATEM — Diacetyl Tartaric Acid Esters of Mono- and Diglycerides \| Flaia Food Ingredients | A bakery-focused emulsifier for formulation work around dough strength, gas retention and loaf structure, with further selected uses in flour-based foods. | DATEM / Diacetyl Tartaric Acid Esters of Mono- and Diglycerides | https://www.flaiafood.com/products/datem | `products/datem` |
| 7 | `products/gml` | https://www.flaiafood.com/products/gml | GML — Glycerol Monolaurate \| Flaia Food Ingredients | A lauric-acid glyceride supplied for application-led ingredient evaluation. Product grade and permitted use need to be established for the intended destination. | GML / Glycerol Monolaurate | https://www.flaiafood.com/products/gml | `products/gml` |
| 8 | `products/gms` | https://www.flaiafood.com/products/gms | GMS — Mono- and Diglycerides of Fatty Acids \| Flaia Food Ingredients | A versatile emulsifier family for bakery, frozen desserts and fat-based foods. Select the grade around your process, composition and finished-product requirements. | GMS / Mono- and Diglycerides of Fatty Acids | https://www.flaiafood.com/products/gms | `products/gms` |
| 9 | `products/lecithin` | https://www.flaiafood.com/products/lecithin | Soya Lecithin \| Flaia Food Ingredients | A soy-derived emulsifier for chocolate, bakery, fat-based foods and selected powder-processing applications. The supplied catalogue describes a liquid product. | LECITHIN / Soya Lecithin | https://www.flaiafood.com/products/lecithin | `products/lecithin` |
| 10 | `products/pge` | https://www.flaiafood.com/products/pge | PGE — Polyglycerol Esters of Fatty Acids \| Flaia Food Ingredients | A broad emulsifier family whose behaviour depends on the grade. Begin with the food system, processing conditions and desired emulsion before selecting a product. | PGE / Polyglycerol Esters of Fatty Acids | https://www.flaiafood.com/products/pge | `products/pge` |
| 11 | `products/pgms` | https://www.flaiafood.com/products/pgms | PGMS — Propylene Glycol Esters of Fatty Acids \| Flaia Food Ingredients | An emulsifier for selected aerated and fat-based food systems, where fat dispersion and foam structure need to work together. | PGMS / Propylene Glycol Esters of Fatty Acids | https://www.flaiafood.com/products/pgms | `products/pgms` |
| 12 | `products/pgpr` | https://www.flaiafood.com/products/pgpr | PGPR — Polyglycerol Polyricinoleate \| Flaia Food Ingredients | An emulsifier used in chocolate and selected fat-based systems to support flow and processing. A useful starting point when mould filling and coating behaviour are central to the brief. | PGPR / Polyglycerol Polyricinoleate | https://www.flaiafood.com/products/pgpr | `products/pgpr` |
| 13 | `products/ssl` | https://www.flaiafood.com/products/ssl | SSL — Sodium Stearoyl Lactylate \| Flaia Food Ingredients | An emulsifier used in selected bakery and other food systems, with application work often focused on dough handling, structure and texture. | SSL / Sodium Stearoyl Lactylate | https://www.flaiafood.com/products/ssl | `products/ssl` |
| 14 | `products/sugar-esters` | https://www.flaiafood.com/products/sugar-esters | Sugar Esters — Sucrose Esters of Fatty Acids \| Flaia Food Ingredients | A grade-dependent emulsifier family for a range of food systems. HLB, ester composition and the food’s protein and fat content are important to the selection discussion. | SUCROSE ESTERS / Sucrose Esters of Fatty Acids | https://www.flaiafood.com/products/sugar-esters | `products/sugar-esters` |
| 15 | `quality` | https://www.flaiafood.com/quality | Quality & supply \| Flaia Food Ingredients | See how Flaia coordinates grade specifications, document requests, samples, packaging and export supply. | Clarity at every step of supply. | https://www.flaiafood.com/quality | `quality` |
| 16 | `applications` | https://www.flaiafood.com/applications | Applications \| Flaia Food Ingredients | Explore food emulsifier applications in bakery, dairy, chocolate, beverages, fats and flour products. | Food Applications | https://www.flaiafood.com/applications | `applications` |
| 17 | `applications/bakery` | https://www.flaiafood.com/applications/bakery | Bakery emulsifier applications \| Flaia Food Ingredients | Bread, cakes and frozen dough have different requirements. Start with the structure you want to achieve. | Bakery | https://www.flaiafood.com/applications/bakery | `applications/bakery` |
| 18 | `applications/beverages` | https://www.flaiafood.com/applications/beverages | Beverages & Creamer emulsifier applications \| Flaia Food Ingredients | Liquid beverages and spray-dried creamers need different approaches to dispersion and emulsion stability. | Beverages & Creamer | https://www.flaiafood.com/applications/beverages | `applications/beverages` |
| 19 | `applications/chocolate` | https://www.flaiafood.com/applications/chocolate | Chocolate & Confectionery emulsifier applications \| Flaia Food Ingredients | Flow behaviour, mould filling and coating are useful starting points for a chocolate emulsifier brief. | Chocolate & Confectionery | https://www.flaiafood.com/applications/chocolate | `applications/chocolate` |
| 20 | `applications/dairy` | https://www.flaiafood.com/applications/dairy | Dairy & Ice Cream emulsifier applications \| Flaia Food Ingredients | Emulsion, aeration and freezing conditions shape very different product briefs. Share your process before selecting an emulsifier. | Dairy & Ice Cream | https://www.flaiafood.com/applications/dairy | `applications/dairy` |
| 21 | `applications/fats` | https://www.flaiafood.com/applications/fats | Fats & Oils emulsifier applications \| Flaia Food Ingredients | Margarine, shortening and other emulsified fat products call for a close look at the fat blend and production process. | Fats & Oils | https://www.flaiafood.com/applications/fats | `applications/fats` |
| 22 | `applications/noodles` | https://www.flaiafood.com/applications/noodles | Noodles & Flour Products emulsifier applications \| Flaia Food Ingredients | Fresh, dried, instant and frozen flour products each need a specific texture and handling brief. | Noodles & Flour Products | https://www.flaiafood.com/applications/noodles | `applications/noodles` |
| 23 | `blog` | https://www.flaiafood.com/blog | Blog \| Flaia Food Ingredients | Practical notes on food emulsifiers: how to compare grades, prepare an application trial, and build a quotation request a supplier can answer. | Blog | https://www.flaiafood.com/blog | `blog` |
| 24 | `blog/bakery-emulsifier-evaluation` | https://www.flaiafood.com/blog/bakery-emulsifier-evaluation | Preparing a bakery emulsifier evaluation \| Flaia Food Ingredients | Preparing a bakery emulsifier evaluation — food ingredient articles from Flaia. | Preparing a bakery emulsifier evaluation | https://www.flaiafood.com/blog/bakery-emulsifier-evaluation | `blog/bakery-emulsifier-evaluation` |
| 25 | `blog/choosing-food-emulsifiers` | https://www.flaiafood.com/blog/choosing-food-emulsifiers | Choosing a food emulsifier: start with the application \| Flaia Food Ingredients | Choosing a food emulsifier: start with the application — food ingredient articles from Flaia. | Choosing a food emulsifier: start with the application | https://www.flaiafood.com/blog/choosing-food-emulsifiers | `blog/choosing-food-emulsifiers` |
| 26 | `blog/preparing-an-emulsifier-quotation` | https://www.flaiafood.com/blog/preparing-an-emulsifier-quotation | What to include in a food emulsifier quotation request \| Flaia Food Ingredients | What to include in a food emulsifier quotation request — food ingredient articles from Flaia. | What to include in a food emulsifier quotation request | https://www.flaiafood.com/blog/preparing-an-emulsifier-quotation | `blog/preparing-an-emulsifier-quotation` |
| 27 | `contact` | https://www.flaiafood.com/contact | Contact & enquiries \| Flaia Food Ingredients | Contact Flaia about food emulsifier grades, samples, technical documents and export quotations. | Contact Us | https://www.flaiafood.com/contact | `contact` |
| 28 | `privacy` | https://www.flaiafood.com/privacy | Privacy notice \| Flaia Food Ingredients | Read how this static Flaia website handles enquiry information and locally prepared email drafts. | Your enquiry. Your information. | https://www.flaiafood.com/privacy | `privacy` |

## 3. 俄文内容页（`/ru/`，28 页）

| # | 页面 key | URL | Title | Description | H1 | Canonical | hreflang 组 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | https://www.flaiafood.com/ru/ | Продуманная поставка пищевых эмульгаторов — Flaia Food Ingredients | Пищевые эмульгаторы, консультации по применению и поставка ингредиентов от Flaia Food Ingredients. | Пищевые эмульгаторы / для вашего производства | https://www.flaiafood.com/ru/ | `/` |
| 2 | `about` | https://www.flaiafood.com/ru/about | О компании Flaia \| Flaia Food Ingredients | Узнайте, как Flaia помогает зарубежным покупателям с подбором пищевых эмульгаторов, оценкой применения и поставками. | О компании Flaia | https://www.flaiafood.com/ru/about | `about` |
| 3 | `products` | https://www.flaiafood.com/ru/products | Каталог продуктов — Flaia Food Ingredients | Каталог 11 групп пищевых эмульгаторов, включая GMS, PGPR, DATEM, SSL, лецитин и эфиры сахарозы. | Пищевые эмульгаторы | https://www.flaiafood.com/ru/products | `products` |
| 4 | `products/citrem` | https://www.flaiafood.com/ru/products/citrem | CITREM — Эфиры лимонной кислоты моно- и диглицеридов \| Flaia Food Ingredients | Эмульгатор на основе эфиров лимонной кислоты для отдельных пищевых эмульсий. Подбор начинается с состава, условий обработки и требуемой стабильности. | CITREM / Эфиры лимонной кислоты моно- и диглицеридов | https://www.flaiafood.com/ru/products/citrem | `products/citrem` |
| 5 | `products/csl` | https://www.flaiafood.com/ru/products/csl | CSL — Стеароиллактилат кальция \| Flaia Food Ingredients | Эмульгатор для отдельных мучных и других пищевых рецептур. Сравнивая марки, обсудите условия обработки и требуемую текстуру готового продукта. | CSL / Стеароиллактилат кальция | https://www.flaiafood.com/ru/products/csl | `products/csl` |
| 6 | `products/datem` | https://www.flaiafood.com/ru/products/datem | DATEM — Эфиры диацетилвинной кислоты моно- и диглицеридов \| Flaia Food Ingredients | Эмульгатор преимущественно для хлебопечения: прочность теста, удержание газа и структура хлеба, а также отдельные применения в мучных продуктах. | DATEM / Эфиры диацетилвинной кислоты моно- и диглицеридов | https://www.flaiafood.com/ru/products/datem | `products/datem` |
| 7 | `products/gml` | https://www.flaiafood.com/ru/products/gml | GML — Монолаурат глицерина \| Flaia Food Ingredients | Глицерид лауриновой кислоты для оценки в конкретном применении. Для рынка назначения необходимо установить марку и разрешённое использование. | GML / Монолаурат глицерина | https://www.flaiafood.com/ru/products/gml | `products/gml` |
| 8 | `products/gms` | https://www.flaiafood.com/ru/products/gms | GMS — Моно- и диглицериды жирных кислот \| Flaia Food Ingredients | Универсальная группа эмульгаторов для выпечки, замороженных десертов и жировых продуктов. Подбирайте марку с учётом процесса, состава и требований к готовому продукту. | GMS / Моно- и диглицериды жирных кислот | https://www.flaiafood.com/ru/products/gms | `products/gms` |
| 9 | `products/lecithin` | https://www.flaiafood.com/ru/products/lecithin | Соевый лецитин \| Flaia Food Ingredients | Эмульгатор соевого происхождения для шоколада, выпечки, жировых продуктов и отдельных процессов производства порошков. В предоставленном каталоге описан жидкий продукт. | LECITHIN / Соевый лецитин | https://www.flaiafood.com/ru/products/lecithin | `products/lecithin` |
| 10 | `products/pge` | https://www.flaiafood.com/ru/products/pge | PGE — Эфиры полиглицерина и жирных кислот \| Flaia Food Ingredients | Широкая группа эмульгаторов, свойства которых зависят от марки. Перед выбором определите пищевую систему, условия процесса и нужный тип эмульсии. | PGE / Эфиры полиглицерина и жирных кислот | https://www.flaiafood.com/ru/products/pge | `products/pge` |
| 11 | `products/pgms` | https://www.flaiafood.com/ru/products/pgms | PGMS — Эфиры пропиленгликоля и жирных кислот \| Flaia Food Ingredients | Эмульгатор для отдельных взбитых и жировых пищевых систем, где необходимо совместно обеспечить диспергирование жира и структуру пены. | PGMS / Эфиры пропиленгликоля и жирных кислот | https://www.flaiafood.com/ru/products/pgms | `products/pgms` |
| 12 | `products/pgpr` | https://www.flaiafood.com/ru/products/pgpr | PGPR — Полиглицерилполирицинолеат \| Flaia Food Ingredients | Эмульгатор для шоколада и отдельных жировых систем, помогающий управлять текучестью и обработкой. Подходит для начала обсуждения заполнения форм и глазирования. | PGPR / Полиглицерилполирицинолеат | https://www.flaiafood.com/ru/products/pgpr | `products/pgpr` |
| 13 | `products/ssl` | https://www.flaiafood.com/ru/products/ssl | SSL — Стеароиллактилат натрия \| Flaia Food Ingredients | Эмульгатор для отдельных хлебопекарных и других пищевых систем; оценка применения часто посвящена работе с тестом, структуре и текстуре. | SSL / Стеароиллактилат натрия | https://www.flaiafood.com/ru/products/ssl | `products/ssl` |
| 14 | `products/sugar-esters` | https://www.flaiafood.com/ru/products/sugar-esters | Sugar Esters — Сложные эфиры сахарозы и жирных кислот \| Flaia Food Ingredients | Группа эмульгаторов для разных пищевых систем, свойства которой зависят от марки. При подборе важны HLB, состав эфиров, содержание белка и жира в продукте. | SUCROSE ESTERS / Сложные эфиры сахарозы и жирных кислот | https://www.flaiafood.com/ru/products/sugar-esters | `products/sugar-esters` |
| 15 | `quality` | https://www.flaiafood.com/ru/quality | Качество и поставки — Flaia Food Ingredients | Узнайте, как Flaia координирует спецификации марок, запросы документов, образцы, упаковку и экспортные поставки. | Ясность на каждом этапе поставки. | https://www.flaiafood.com/ru/quality | `quality` |
| 16 | `applications` | https://www.flaiafood.com/ru/applications | Применение \| Flaia Food Ingredients | Изучите применение пищевых эмульгаторов в выпечке, молочных продуктах, шоколаде, напитках, жирах и мучных изделиях. | Применение в пищевой промышленности | https://www.flaiafood.com/ru/applications | `applications` |
| 17 | `applications/bakery` | https://www.flaiafood.com/ru/applications/bakery | Применение эмульгаторов: Хлебопечение \| Flaia Food Ingredients | Хлеб, кексы и замороженное тесто требуют разных решений. Начните с желаемой структуры изделия. | Хлебопечение | https://www.flaiafood.com/ru/applications/bakery | `applications/bakery` |
| 18 | `applications/beverages` | https://www.flaiafood.com/ru/applications/beverages | Применение эмульгаторов: Напитки и сухие сливки \| Flaia Food Ingredients | Для жидких напитков и сухих сливок нужны разные подходы к диспергированию и устойчивости эмульсии. | Напитки и сухие сливки | https://www.flaiafood.com/ru/applications/beverages | `applications/beverages` |
| 19 | `applications/chocolate` | https://www.flaiafood.com/ru/applications/chocolate | Применение эмульгаторов: Шоколад и кондитерские изделия \| Flaia Food Ingredients | Для шоколада важны текучесть, заполнение форм и поведение при глазировании. | Шоколад и кондитерские изделия | https://www.flaiafood.com/ru/applications/chocolate | `applications/chocolate` |
| 20 | `applications/dairy` | https://www.flaiafood.com/ru/applications/dairy | Применение эмульгаторов: Молочные продукты и мороженое \| Flaia Food Ingredients | Эмульсия, взбивание и замораживание по-разному влияют на выбор ингредиента. Опишите процесс перед подбором эмульгатора. | Молочные продукты и мороженое | https://www.flaiafood.com/ru/applications/dairy | `applications/dairy` |
| 21 | `applications/fats` | https://www.flaiafood.com/ru/applications/fats | Применение эмульгаторов: Жиры и масла \| Flaia Food Ingredients | Для маргарина, шортенинга и других эмульгированных жиров важны состав жировой смеси и процесс производства. | Жиры и масла | https://www.flaiafood.com/ru/applications/fats | `applications/fats` |
| 22 | `applications/noodles` | https://www.flaiafood.com/ru/applications/noodles | Применение эмульгаторов: Лапша и мучные изделия \| Flaia Food Ingredients | Свежие, сухие, быстрого приготовления и замороженные изделия требуют разных свойств при обработке и хранении. | Лапша и мучные изделия | https://www.flaiafood.com/ru/applications/noodles | `applications/noodles` |
| 23 | `blog` | https://www.flaiafood.com/ru/blog | Блог \| Flaia Food Ingredients | Практические заметки о пищевых эмульгаторах: как сравнивать марки, готовить испытание в продукте и составлять запрос, на который ответит поставщик. | Блог | https://www.flaiafood.com/ru/blog | `blog` |
| 24 | `blog/bakery-emulsifier-evaluation` | https://www.flaiafood.com/ru/blog/bakery-emulsifier-evaluation | Как подготовить испытание эмульгатора для выпечки \| Flaia Food Ingredients | Подготовка испытания эмульгатора для выпечки — статьи о пищевых ингредиентах от Flaia. | Как подготовить испытание эмульгатора для выпечки | https://www.flaiafood.com/ru/blog/bakery-emulsifier-evaluation | `blog/bakery-emulsifier-evaluation` |
| 25 | `blog/choosing-food-emulsifiers` | https://www.flaiafood.com/ru/blog/choosing-food-emulsifiers | Как выбрать пищевой эмульгатор: начните с применения \| Flaia Food Ingredients | Выбор пищевого эмульгатора: начните с применения — статьи о пищевых ингредиентах от Flaia. | Как выбрать пищевой эмульгатор: начните с применения | https://www.flaiafood.com/ru/blog/choosing-food-emulsifiers | `blog/choosing-food-emulsifiers` |
| 26 | `blog/preparing-an-emulsifier-quotation` | https://www.flaiafood.com/ru/blog/preparing-an-emulsifier-quotation | Что включить в запрос цены на пищевой эмульгатор \| Flaia Food Ingredients | Что включить в запрос цены на пищевой эмульгатор — статьи о пищевых ингредиентах от Flaia. | Что включить в запрос цены на пищевой эмульгатор | https://www.flaiafood.com/ru/blog/preparing-an-emulsifier-quotation | `blog/preparing-an-emulsifier-quotation` |
| 27 | `contact` | https://www.flaiafood.com/ru/contact | Контакты и запросы — Flaia Food Ingredients | Свяжитесь с Flaia по вопросам марок пищевых эмульгаторов, образцов, технических документов и экспортных предложений. | Связаться с нами | https://www.flaiafood.com/ru/contact | `contact` |
| 28 | `privacy` | https://www.flaiafood.com/ru/privacy | Уведомление о конфиденциальности — Flaia Food Ingredients | Узнайте, как статический сайт Flaia обрабатывает сведения запроса и локально подготовленные письма. | Ваш запрос и ваши данные | https://www.flaiafood.com/ru/privacy | `privacy` |

## 4. 阿拉伯文内容页（`/ar/`，RTL，28 页）

| # | 页面 key | URL | Title | Description | H1 | Canonical | hreflang 组 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | https://www.flaiafood.com/ar/ | توريد مدروس للمستحلبات الغذائية — Flaia Food Ingredients | مستحلبات غذائية وإرشاد تطبيقي وتوريد مكونات من Flaia Food Ingredients. | المستحلبات الغذائية / لاحتياجات إنتاجك | https://www.flaiafood.com/ar/ | `/` |
| 2 | `about` | https://www.flaiafood.com/ar/about | عن Flaia \| Flaia Food Ingredients | تعرّف كيف تنسق Flaia اختيار المستحلبات الغذائية وتقييم تطبيقها ودعم توريدها للمشترين الدوليين. | عن Flaia | https://www.flaiafood.com/ar/about | `about` |
| 3 | `products` | https://www.flaiafood.com/ar/products | دليل المنتجات — Flaia Food Ingredients | تصفح 11 مجموعة من المستحلبات الغذائية، منها GMS وPGPR وDATEM وSSL والليسيثين وإسترات السكروز. | المستحلبات الغذائية | https://www.flaiafood.com/ar/products | `products` |
| 4 | `products/citrem` | https://www.flaiafood.com/ar/products/citrem | CITREM — إسترات حمض الستريك لأحادي وثنائي الغليسريد \| Flaia Food Ingredients | مستحلب من إسترات حمض الستريك لبعض الأنظمة الغذائية المستحلبة. يبدأ الاختيار بالتركيب وظروف المعالجة والثبات المطلوب. | CITREM / إسترات حمض الستريك لأحادي وثنائي الغليسريد | https://www.flaiafood.com/ar/products/citrem | `products/citrem` |
| 5 | `products/csl` | https://www.flaiafood.com/ar/products/csl | CSL — ستيارويل لاكتيلات الكالسيوم \| Flaia Food Ingredients | مستحلب لبعض تركيبات الدقيق وغيرها من الأغذية. ناقش ظروف المعالجة والقوام النهائي المطلوب عند مقارنة الأصناف المتاحة. | CSL / ستيارويل لاكتيلات الكالسيوم | https://www.flaiafood.com/ar/products/csl | `products/csl` |
| 6 | `products/datem` | https://www.flaiafood.com/ar/products/datem | DATEM — إسترات حمض ثنائي الأسيتيل الطرطريك لأحادي وثنائي الغليسريد \| Flaia Food Ingredients | مستحلب يركز على المخبوزات لتطوير قوة العجين واحتفاظه بالغاز وبنية الرغيف، مع استخدامات محددة أخرى في منتجات الدقيق. | DATEM / إسترات حمض ثنائي الأسيتيل الطرطريك لأحادي وثنائي الغليسريد | https://www.flaiafood.com/ar/products/datem | `products/datem` |
| 7 | `products/gml` | https://www.flaiafood.com/ar/products/gml | GML — أحادي لورات الغليسيرول \| Flaia Food Ingredients | غليسريد من حمض اللوريك يُقدم لتقييم المكون حسب التطبيق. يجب تحديد الصنف والاستخدام المسموح به في الوجهة المقصودة. | GML / أحادي لورات الغليسيرول | https://www.flaiafood.com/ar/products/gml | `products/gml` |
| 8 | `products/gms` | https://www.flaiafood.com/ar/products/gms | GMS — أحادي وثنائي غليسريد الأحماض الدهنية \| Flaia Food Ingredients | مجموعة متعددة الاستخدامات من المستحلبات للمخبوزات والحلويات المجمدة والمنتجات الدهنية. اختر الصنف وفق العملية والتركيب ومتطلبات المنتج النهائي. | GMS / أحادي وثنائي غليسريد الأحماض الدهنية | https://www.flaiafood.com/ar/products/gms | `products/gms` |
| 9 | `products/lecithin` | https://www.flaiafood.com/ar/products/lecithin | ليسيثين الصويا \| Flaia Food Ingredients | مستحلب من مصدر الصويا للشوكولاتة والمخبوزات والمنتجات الدهنية وبعض تطبيقات تصنيع المساحيق. يصف الكتالوج المتاح منتجاً سائلاً. | LECITHIN / ليسيثين الصويا | https://www.flaiafood.com/ar/products/lecithin | `products/lecithin` |
| 10 | `products/pge` | https://www.flaiafood.com/ar/products/pge | PGE — إسترات البولي غليسيرول والأحماض الدهنية \| Flaia Food Ingredients | مجموعة واسعة من المستحلبات يعتمد سلوكها على الصنف. ابدأ بنوع الغذاء وظروف العملية والمستحلب المطلوب قبل اختيار المنتج. | PGE / إسترات البولي غليسيرول والأحماض الدهنية | https://www.flaiafood.com/ar/products/pge | `products/pge` |
| 11 | `products/pgms` | https://www.flaiafood.com/ar/products/pgms | PGMS — إسترات البروبيلين غليكول والأحماض الدهنية \| Flaia Food Ingredients | مستحلب لبعض الأنظمة الغذائية المهواة والدهنية التي تحتاج إلى تشتت الدهون وبنية الرغوة معاً. | PGMS / إسترات البروبيلين غليكول والأحماض الدهنية | https://www.flaiafood.com/ar/products/pgms | `products/pgms` |
| 12 | `products/pgpr` | https://www.flaiafood.com/ar/products/pgpr | PGPR — بولي غليسيرول بولي ريسينوليات \| Flaia Food Ingredients | مستحلب يستخدم في الشوكولاتة وبعض الأنظمة الدهنية لدعم الانسياب والتصنيع. يُعد نقطة بداية مفيدة عند التركيز على ملء القوالب وسلوك التغطية. | PGPR / بولي غليسيرول بولي ريسينوليات | https://www.flaiafood.com/ar/products/pgpr | `products/pgpr` |
| 13 | `products/ssl` | https://www.flaiafood.com/ar/products/ssl | SSL — ستيارويل لاكتيلات الصوديوم \| Flaia Food Ingredients | مستحلب لبعض المخبوزات والأنظمة الغذائية الأخرى، ويركز تقييم تطبيقه غالباً على مناولة العجين والبنية والقوام. | SSL / ستيارويل لاكتيلات الصوديوم | https://www.flaiafood.com/ar/products/ssl | `products/ssl` |
| 14 | `products/sugar-esters` | https://www.flaiafood.com/ar/products/sugar-esters | Sugar Esters — إسترات السكروز والأحماض الدهنية \| Flaia Food Ingredients | مجموعة مستحلبات لتطبيقات غذائية متعددة تختلف حسب الصنف. تُعد قيمة HLB وتركيب الإسترات ومحتوى البروتين والدهون عوامل مهمة في الاختيار. | SUCROSE ESTERS / إسترات السكروز والأحماض الدهنية | https://www.flaiafood.com/ar/products/sugar-esters | `products/sugar-esters` |
| 15 | `quality` | https://www.flaiafood.com/ar/quality | الجودة والتوريد — Flaia Food Ingredients | تعرف كيف تنسق Flaia مواصفات الأصناف وطلبات المستندات والعينات والعبوات والتوريد للتصدير. | وضوح في كل خطوة من خطوات التوريد. | https://www.flaiafood.com/ar/quality | `quality` |
| 16 | `applications` | https://www.flaiafood.com/ar/applications | التطبيقات \| Flaia Food Ingredients | استكشف تطبيقات المستحلبات الغذائية في المخبوزات والألبان والشوكولاتة والمشروبات والدهون ومنتجات الدقيق. | التطبيقات الغذائية | https://www.flaiafood.com/ar/applications | `applications` |
| 17 | `applications/bakery` | https://www.flaiafood.com/ar/applications/bakery | تطبيقات المستحلبات: المخبوزات \| Flaia Food Ingredients | يختلف الخبز والكعك والعجين المجمد في احتياجاته. ابدأ بالبنية المطلوبة للمنتج. | المخبوزات | https://www.flaiafood.com/ar/applications/bakery | `applications/bakery` |
| 18 | `applications/beverages` | https://www.flaiafood.com/ar/applications/beverages | تطبيقات المستحلبات: المشروبات ومبيضات القهوة \| Flaia Food Ingredients | تختلف المشروبات السائلة ومبيضات القهوة المجففة في التشتت وثبات المستحلب. | المشروبات ومبيضات القهوة | https://www.flaiafood.com/ar/applications/beverages | `applications/beverages` |
| 19 | `applications/chocolate` | https://www.flaiafood.com/ar/applications/chocolate | تطبيقات المستحلبات: الشوكولاتة والحلويات \| Flaia Food Ingredients | يُعد الانسياب وملء القوالب والتغطية نقاط بداية مهمة عند اختيار مستحلب الشوكولاتة. | الشوكولاتة والحلويات | https://www.flaiafood.com/ar/applications/chocolate | `applications/chocolate` |
| 20 | `applications/dairy` | https://www.flaiafood.com/ar/applications/dairy | تطبيقات المستحلبات: الألبان والآيس كريم \| Flaia Food Ingredients | تؤثر ظروف الاستحلاب والخفق والتجميد بطرق مختلفة؛ صف العملية قبل اختيار المستحلب. | الألبان والآيس كريم | https://www.flaiafood.com/ar/applications/dairy | `applications/dairy` |
| 21 | `applications/fats` | https://www.flaiafood.com/ar/applications/fats | تطبيقات المستحلبات: الدهون والزيوت \| Flaia Food Ingredients | يعتمد اختيار المستحلب للمارغرين والسمن الصناعي والمنتجات الدهنية على خليط الدهون وعملية التصنيع. | الدهون والزيوت | https://www.flaiafood.com/ar/applications/fats | `applications/fats` |
| 22 | `applications/noodles` | https://www.flaiafood.com/ar/applications/noodles | تطبيقات المستحلبات: المعكرونة ومنتجات الدقيق \| Flaia Food Ingredients | تختلف المنتجات الطازجة والمجففة والفورية والمجمدة في متطلبات القوام والمناولة والتخزين. | المعكرونة ومنتجات الدقيق | https://www.flaiafood.com/ar/applications/noodles | `applications/noodles` |
| 23 | `blog` | https://www.flaiafood.com/ar/blog | المدونة \| Flaia Food Ingredients | ملاحظات عملية عن المستحلبات الغذائية: كيف تقارن الأصناف وتُعدّ تجربة تطبيقية وطلب عرض سعر يمكن للمورّد الرد عليه. | المدونة | https://www.flaiafood.com/ar/blog | `blog` |
| 24 | `blog/bakery-emulsifier-evaluation` | https://www.flaiafood.com/ar/blog/bakery-emulsifier-evaluation | التحضير لتقييم مستحلب للمخبوزات \| Flaia Food Ingredients | التحضير لتقييم مستحلب للمخبوزات — مقالات المكونات الغذائية من Flaia. | التحضير لتقييم مستحلب للمخبوزات | https://www.flaiafood.com/ar/blog/bakery-emulsifier-evaluation | `blog/bakery-emulsifier-evaluation` |
| 25 | `blog/choosing-food-emulsifiers` | https://www.flaiafood.com/ar/blog/choosing-food-emulsifiers | اختيار المستحلب الغذائي: ابدأ بالتطبيق \| Flaia Food Ingredients | اختيار المستحلب الغذائي: ابدأ بالتطبيق — مقالات المكونات الغذائية من Flaia. | اختيار المستحلب الغذائي: ابدأ بالتطبيق | https://www.flaiafood.com/ar/blog/choosing-food-emulsifiers | `blog/choosing-food-emulsifiers` |
| 26 | `blog/preparing-an-emulsifier-quotation` | https://www.flaiafood.com/ar/blog/preparing-an-emulsifier-quotation | ما الذي تذكره في طلب عرض سعر لمستحلب غذائي؟ \| Flaia Food Ingredients | ما الذي تذكره في طلب عرض سعر لمستحلب غذائي؟ — مقالات المكونات الغذائية من Flaia. | ما الذي تذكره في طلب عرض سعر لمستحلب غذائي؟ | https://www.flaiafood.com/ar/blog/preparing-an-emulsifier-quotation | `blog/preparing-an-emulsifier-quotation` |
| 27 | `contact` | https://www.flaiafood.com/ar/contact | الاتصال والاستفسارات — Flaia Food Ingredients | تواصل مع Flaia بشأن أصناف المستحلبات الغذائية والعينات والمستندات الفنية وعروض التصدير. | اتصل بنا | https://www.flaiafood.com/ar/contact | `contact` |
| 28 | `privacy` | https://www.flaiafood.com/ar/privacy | إشعار الخصوصية — Flaia Food Ingredients | اقرأ كيف يتعامل موقع Flaia الثابت مع معلومات الاستفسار ومسودات البريد المعدة محلياً. | استفسارك وبياناتك | https://www.flaiafood.com/ar/privacy | `privacy` |

## 5. 本地化 404（3 套，均 noindex）

| 语种 | 触发路径 | Title | Description | H1 | robots | canonical / hreflang |
| --- | --- | --- | --- | --- | --- | --- |
| EN | 未匹配的根路径，如 `/not-a-page` | Page not found \| Flaia Food Ingredients | The requested page is not available. Browse food emulsifier products, applications or contact Flaia. | Page not found | `noindex,follow` | 均不输出 |
| RU | 未匹配的 `/ru/...`、或缺失译文的 RU 内容 | Страница не найдена \| Flaia Food Ingredients | Запрошенная страница недоступна. Перейдите к продуктам, применениям или свяжитесь с Flaia. | Страница не найдена | `noindex,follow` | 均不输出 |
| AR | 未匹配的 `/ar/...`、或缺失译文的 AR 内容 | الصفحة غير موجودة \| Flaia Food Ingredients | الصفحة المطلوبة غير متاحة. تصفح المنتجات أو التطبيقات أو تواصل مع Flaia. | الصفحة غير موجودة | `noindex,follow` | 均不输出 |

说明：
- EN 404 的 title / description / H1 沿用参考站 `website/404.html`（品牌已替换）；**RU / AR 404 为本次新增文案**，参考站无对应页，须按 D06 在上线后纳入译审。
- 必须返回 **HTTP 404**（不得 200 软 404、不得 301 回英文）；不输出 canonical 与 hreflang，避免 404 进入语言集群。
- 参考站 404 为 `noindex,nofollow`；此处定为 `noindex,follow`（保留站内导航可爬），属技术 SEO 规范项，可回退为 `noindex,nofollow`。
- 404 保留参考站结构：首页 / 产品 / 联系三个按钮 + 站内导航 + 语言切换（缺失语种隐藏）。

## 6. 汇总校验

| 校验项 | 结果 |
| --- | --- |
| 内容页总数 | 84（EN 28 / RU 28 / AR 28） |
| 已移除 | `enquiry.html` × 3（询盘并入 `/contact`） |
| 404 | 3（EN/RU/AR 各 1，均 noindex） |
| title 重复 | 0 |
| description 重复 | 0 |
| 每页 H1 数量 | 全部为 1 |
| hreflang 齐备 | 84/84 均含 en、ru、ar、x-default |
| 残留 `FALAIYA` 字样 | 0（title / description / H1 已全量替换） |
| 缺译页面 | 0（上线时三语全量齐备） |
| 免责声明残留（title / description / H1 / JSON-LD） | 0（D07 v2 扫描） |

长度体检（品牌替换后字符数）：

| 语种 | title > 60 | title > 70 | description > 160 |
| --- | --- | --- | --- |
| EN | 14 | 6 | 6 |
| RU | 16 | 10 | 2 |
| AR | 13 | 4 | 0 |

处理原则：本期**照发**（D06），不擅自压缩；如需缩短，按 `02-metadata-sitemap-robots-spec.md` §1.3 执行，且须先确认。

## 7. 参考站缺陷与待办（不自行改写）

1. **隐私页文案与实现不符（D14）**：`/privacy` 现文描述「静态站点 + 本地生成邮件草稿」，新站改为 Serverless `/api/enquiry` + Resend/SMTP 后必须同步改写；该页 title/description 一并在法务审阅时重写（D15）。当前清单仅保留原值占位，**不可直接上线**。
2. **超长 title**：产品页把「牌号 — 化学名 | Flaia Food Ingredients」全量拼接，最长 93 字符（AR DATEM），SERP 会截断。待确认是否允许把后缀缩短为 `| Flaia`（仅影响产品/应用/博客页）。
3. **H1 分段粘连**：EN 首页、11 个产品页、RU/AR 首页的 H1 由 `<br>` 或 `<span>` 拼接，源 DOM 无空白。新站为模板重建，须在换行点输出空格，**不得改文字**。
4. **og:image 尺寸不符**：参考站 `/assets/og-banner.jpg` 为 1200×406，`summary_large_image` 建议 1200×630（见 02 §2）。
5. **品牌图形（D19）**：`og:image`、`logo`、favicon 现沿用参考站 FALAIYA 资产，交付前必须替换为 Flaia 资产；客户提供前用中性占位并在交付说明标注。
6. **结构化数据缺口**：参考站有 Organization / WebSite / BreadcrumbList / BlogPosting，**无 Product、无 FAQPage**（首页与 11 个产品页存在 FAQ 区块）。补标方案见 02 §4。
7. **`web/` 待校验**：当前工作区无 `web/`，本文档以 `website/` 为唯一事实源；`web/` 产出后按 §6 逐条回填，差异记入 `04-i18n-url-seo-rules.md` §7。
8. **正文免责措辞（D07 v2）**：参考站正文有 40 页出现 `Indicative`、`subject to`、`to be confirmed`、`approximate`、`ориентировоч`、`справочн`、`уточня`、`استرشاد`、`تقريب` 等措辞（典型如产品页「Indicative packaging / Indicative shelf life … subject to confirmation」）。这些**不在 title / description / H1 / JSON-LD 中**，故本清单不改；按 D07 v2 应在正文移植阶段删除或改为确定表述，由内容实现方执行，改后需回填本清单的 description 复核。

## 8. D17 视觉回归取样：12 个关键页（每模板 1 页）

D17 要求「全页 3 视口 + 断点 + DOM 对比，12 个关键页人工签字」。12 个关键页与 12 套模板一一对应，SEO 侧在每个取样页上同步核对 metadata（本表即签字时的 SEO 检查清单）：

| # | 模板 | 取样 URL（EN） | 对应本清单行 | SEO 必核字段 |
| --- | --- | --- | --- | --- |
| 1 | 首页 | `/` | §2 #1 | title / description / H1 / canonical / 4 条 hreflang |
| 2 | 关于 | `/about` | §2 #2 | 同上 |
| 3 | 产品列表 | `/products` | §2 #3 | 同上 |
| 4 | 产品详情 | `/products/datem` | §2 #6 | 同上 + H1 两段不粘连 |
| 5 | 应用列表 | `/applications` | §2 #16 | 同上 |
| 6 | 应用详情 | `/applications/bakery` | §2 #17 | 同上 |
| 7 | 博客列表 | `/blog` | §2 #23 | 同上 |
| 8 | 博客文章 | `/blog/choosing-food-emulsifiers` | §2 #25 | 同上 + `BlogPosting` |
| 9 | 质量与供应 | `/quality` | §2 #15 | 同上 |
| 10 | 联系 | `/contact` | §2 #27 | 同上（询盘已并入） |
| 11 | 隐私 | `/privacy` | §2 #28 | title / description 待 D14 改写后复核 |
| 12 | 404 | 不存在的路径 | §5 | HTTP 404 + `noindex` + 无 canonical/hreflang |

- 3 视口：桌面（≥1280）、平板（768–1024）、手机（≤480）；断点按 `web/` 实现取值。
- DOM 对比：以本清单的 title / description / H1 / canonical / hreflang 为基准，与参考站逐项比对，只允许「品牌替换 + URL 结构 + 上述规范项」三类差异。
- RU / AR 取样：同一组 12 个 key 各抽 1 页，按 `04` §10 的 10 条清单核对，不重复做全量视觉签字。

## 附录 A：hreflang 组完整展开（28 组 × 4 条）

| 组 key | en | ru | ar | x-default |
| --- | --- | --- | --- | --- |
| `/` | https://www.flaiafood.com/ | https://www.flaiafood.com/ru/ | https://www.flaiafood.com/ar/ | https://www.flaiafood.com/ |
| `about` | https://www.flaiafood.com/about | https://www.flaiafood.com/ru/about | https://www.flaiafood.com/ar/about | https://www.flaiafood.com/about |
| `products` | https://www.flaiafood.com/products | https://www.flaiafood.com/ru/products | https://www.flaiafood.com/ar/products | https://www.flaiafood.com/products |
| `products/citrem` | https://www.flaiafood.com/products/citrem | https://www.flaiafood.com/ru/products/citrem | https://www.flaiafood.com/ar/products/citrem | https://www.flaiafood.com/products/citrem |
| `products/csl` | https://www.flaiafood.com/products/csl | https://www.flaiafood.com/ru/products/csl | https://www.flaiafood.com/ar/products/csl | https://www.flaiafood.com/products/csl |
| `products/datem` | https://www.flaiafood.com/products/datem | https://www.flaiafood.com/ru/products/datem | https://www.flaiafood.com/ar/products/datem | https://www.flaiafood.com/products/datem |
| `products/gml` | https://www.flaiafood.com/products/gml | https://www.flaiafood.com/ru/products/gml | https://www.flaiafood.com/ar/products/gml | https://www.flaiafood.com/products/gml |
| `products/gms` | https://www.flaiafood.com/products/gms | https://www.flaiafood.com/ru/products/gms | https://www.flaiafood.com/ar/products/gms | https://www.flaiafood.com/products/gms |
| `products/lecithin` | https://www.flaiafood.com/products/lecithin | https://www.flaiafood.com/ru/products/lecithin | https://www.flaiafood.com/ar/products/lecithin | https://www.flaiafood.com/products/lecithin |
| `products/pge` | https://www.flaiafood.com/products/pge | https://www.flaiafood.com/ru/products/pge | https://www.flaiafood.com/ar/products/pge | https://www.flaiafood.com/products/pge |
| `products/pgms` | https://www.flaiafood.com/products/pgms | https://www.flaiafood.com/ru/products/pgms | https://www.flaiafood.com/ar/products/pgms | https://www.flaiafood.com/products/pgms |
| `products/pgpr` | https://www.flaiafood.com/products/pgpr | https://www.flaiafood.com/ru/products/pgpr | https://www.flaiafood.com/ar/products/pgpr | https://www.flaiafood.com/products/pgpr |
| `products/ssl` | https://www.flaiafood.com/products/ssl | https://www.flaiafood.com/ru/products/ssl | https://www.flaiafood.com/ar/products/ssl | https://www.flaiafood.com/products/ssl |
| `products/sugar-esters` | https://www.flaiafood.com/products/sugar-esters | https://www.flaiafood.com/ru/products/sugar-esters | https://www.flaiafood.com/ar/products/sugar-esters | https://www.flaiafood.com/products/sugar-esters |
| `quality` | https://www.flaiafood.com/quality | https://www.flaiafood.com/ru/quality | https://www.flaiafood.com/ar/quality | https://www.flaiafood.com/quality |
| `applications` | https://www.flaiafood.com/applications | https://www.flaiafood.com/ru/applications | https://www.flaiafood.com/ar/applications | https://www.flaiafood.com/applications |
| `applications/bakery` | https://www.flaiafood.com/applications/bakery | https://www.flaiafood.com/ru/applications/bakery | https://www.flaiafood.com/ar/applications/bakery | https://www.flaiafood.com/applications/bakery |
| `applications/beverages` | https://www.flaiafood.com/applications/beverages | https://www.flaiafood.com/ru/applications/beverages | https://www.flaiafood.com/ar/applications/beverages | https://www.flaiafood.com/applications/beverages |
| `applications/chocolate` | https://www.flaiafood.com/applications/chocolate | https://www.flaiafood.com/ru/applications/chocolate | https://www.flaiafood.com/ar/applications/chocolate | https://www.flaiafood.com/applications/chocolate |
| `applications/dairy` | https://www.flaiafood.com/applications/dairy | https://www.flaiafood.com/ru/applications/dairy | https://www.flaiafood.com/ar/applications/dairy | https://www.flaiafood.com/applications/dairy |
| `applications/fats` | https://www.flaiafood.com/applications/fats | https://www.flaiafood.com/ru/applications/fats | https://www.flaiafood.com/ar/applications/fats | https://www.flaiafood.com/applications/fats |
| `applications/noodles` | https://www.flaiafood.com/applications/noodles | https://www.flaiafood.com/ru/applications/noodles | https://www.flaiafood.com/ar/applications/noodles | https://www.flaiafood.com/applications/noodles |
| `blog` | https://www.flaiafood.com/blog | https://www.flaiafood.com/ru/blog | https://www.flaiafood.com/ar/blog | https://www.flaiafood.com/blog |
| `blog/bakery-emulsifier-evaluation` | https://www.flaiafood.com/blog/bakery-emulsifier-evaluation | https://www.flaiafood.com/ru/blog/bakery-emulsifier-evaluation | https://www.flaiafood.com/ar/blog/bakery-emulsifier-evaluation | https://www.flaiafood.com/blog/bakery-emulsifier-evaluation |
| `blog/choosing-food-emulsifiers` | https://www.flaiafood.com/blog/choosing-food-emulsifiers | https://www.flaiafood.com/ru/blog/choosing-food-emulsifiers | https://www.flaiafood.com/ar/blog/choosing-food-emulsifiers | https://www.flaiafood.com/blog/choosing-food-emulsifiers |
| `blog/preparing-an-emulsifier-quotation` | https://www.flaiafood.com/blog/preparing-an-emulsifier-quotation | https://www.flaiafood.com/ru/blog/preparing-an-emulsifier-quotation | https://www.flaiafood.com/ar/blog/preparing-an-emulsifier-quotation | https://www.flaiafood.com/blog/preparing-an-emulsifier-quotation |
| `contact` | https://www.flaiafood.com/contact | https://www.flaiafood.com/ru/contact | https://www.flaiafood.com/ar/contact | https://www.flaiafood.com/contact |
| `privacy` | https://www.flaiafood.com/privacy | https://www.flaiafood.com/ru/privacy | https://www.flaiafood.com/ar/privacy | https://www.flaiafood.com/privacy |

规则：`x-default` 恒指向英文版；`en` 恒指向根路径版本；三条互为对称（任意一页都输出同一组 4 条）。缺译语种不输出该条（详见 04 §3）。

