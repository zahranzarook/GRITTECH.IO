// GRIT Free Tools: small, single-purpose tools that run in the visitor's browser. No sign-up, no uploads.
// One entry here = one indexable page at /free-tools/<slug>/ (built by scripts/free-tools-pages.mjs), listed in the
// /free-tools/ directory and its category page. The tool's code lives in src/free-tools/tools/<slug>.js and is loaded
// only on that tool's page.
//
// SEO: `title` (under ~60 characters) and `desc` (under ~160) are unique per tool; `h1` is the visible heading.
// `faq` feeds both the visible FAQ and the FAQPage structured data, so keep them in step with what the tool really does.
// `upgrade` points at the Grit Studio desktop app that does the same job in more depth (optional).

export const FREE_TOOLS_TITLE = 'Free Online Tools: PDF, Image, Calculators & More | GRIT';
export const FREE_TOOLS_DESC = '100% free online tools: merge and compress PDFs, convert and resize images, QR codes, invoices and calculators. No sign-up, no limits, no watermark, no uploads.';

export const CATEGORIES = [
  { key: 'converters', name: 'File converters', icon: 'i-tools', line: 'Drop a file, pick a format, download.',
    title: 'Free File Converter Online: Images, PDF & Audio | GRIT',
    desc: 'Free file converter in your browser: JPG, PNG, WebP, BMP, ICO and PDF, PDF to images, and audio to WAV. Drop a file on a format. No upload, no sign-up.' },
  { key: 'pdf', name: 'PDF tools', icon: 'i-file', line: 'Merge, split, compress and convert PDF files.',
    title: 'Free PDF Tools Online: Merge, Split, Compress | GRIT',
    desc: 'Free PDF tools in your browser: merge, split and compress PDFs, convert PDF to JPG and images to PDF. Your files are not uploaded. No sign-up.' },
  { key: 'image', name: 'Image tools', icon: 'i-theme', line: 'Compress, resize and convert pictures.',
    title: 'Free Image Tools Online: Compress, Resize, Convert | GRIT',
    desc: 'Compress, resize and convert JPG, PNG and WebP images for free, right in your browser. Your pictures stay on your device. No sign-up.' },
  { key: 'calculators', name: 'Calculators', icon: 'i-grid', line: 'Quick answers for money and numbers.',
    title: 'Free Online Calculators: Profit, Percentage, Loan | GRIT',
    desc: 'Free calculators for business and everyday sums: profit margin and markup, percentages, and loan and EMI repayments. Instant results, no sign-up.' },
  { key: 'generators', name: 'Generators', icon: 'i-shape', line: 'Make QR codes, invoices and colour palettes.',
    title: 'Free Generators: QR Codes, Invoices, Colour Palettes | GRIT',
    desc: 'Make QR codes, PDF invoices and colour palettes for free in your browser. Download straight to your device. No sign-up, no watermark.' },
  { key: 'developer', name: 'Text & developer', icon: 'i-prompt', line: 'Format JSON, count words and more.',
    title: 'Free Text & Developer Tools: JSON Formatter, Word Counter | GRIT',
    desc: 'Free text and developer tools that run in your browser: format and validate JSON, count words and characters. Nothing you paste is sent anywhere.' },
];

// Next steps: the quiet strip at the bottom of each tool page that points to the rest of GRIT. No prices here:
// these pages are for trust and traffic. Each category has a default; a tool can set its own `next`.
export const NEXT_STEPS = {
  build: { icon: 'i-web', label: 'GRIT Software', text: 'Want a website or app built for your business? Tell us your idea and get a clear plan in writing.', cta: 'Start a project', href: '/?start=web' },
  automate: { icon: 'i-auto', label: 'GRIT Intelligence', text: 'Doing this by hand every week? We build AI agents and automations that do it for you.', cta: 'See AI & automation', href: '/services/ai-automation/' },
  skills: { icon: 'i-prompt', label: 'GRIT Market', text: 'Get more out of ChatGPT, Claude and Gemini with ready-made AI skills for your industry.', cta: 'Explore AI skills', href: '/market/ai-skills/' },
  themes: { icon: 'i-theme', label: 'GRIT Market', text: 'Launching a website? Start from a polished theme you can make your own.', cta: 'Browse website themes', href: '/market/website-themes/' },
  ui: { icon: 'i-shape', label: 'GRIT Market', text: 'Designing an app or site? Save hours with ready-made UI elements, icons and design systems.', cta: 'Explore UI elements', href: '/market/ui-elements/' },
  learn: { icon: 'i-learn', label: 'GRIT Academy', text: 'Learn to build with AI, step by step. Short, hands-on programs, free to start.', cta: 'Start learning free', href: '/learn/' },
};
// Grit Studio desktop apps promoted on the free tools pages (no prices). Directory showcase + per-category picks.
export const STUDIO_SHOWCASE = ['gritphoto', 'gritvector', 'gritpdf', 'gritcut', 'gritsculpt', 'gritcad', 'gritsheets', 'gritconvert'];
export const CATEGORY_APPS = {
  converters: ['gritconvert', 'gritphoto', 'gritencode'], pdf: ['gritpdf', 'gritwriter', 'gritlayout'],
  image: ['gritphoto', 'gritraw', 'gritlibrary'], calculators: ['gritsheets', 'gritaccounts', 'gritwriter'],
  generators: ['gritvector', 'gritaccounts', 'gritlayout'], developer: ['gritcode', 'gritwriter', 'gritchat'],
};
export const CATEGORY_NEXT = { converters: 'ui', pdf: 'automate', image: 'themes', calculators: 'build', generators: 'skills', developer: 'learn' };

const studio = (gid, name) => ({ href: `/products/grit-studio/${gid}/`, name });

export const FREE_TOOLS = [
  // ---- Converters -----------------------------------------------------------
  { slug: 'file-converter', cat: 'converters', icon: 'i-tools', name: 'File Converter', featured: true,
    short: 'Drop a file on a format: images, PDF and audio.',
    title: 'Free File Converter: Drop a File, Pick a Format | GRIT',
    desc: 'Convert images, PDFs and audio for free: JPG, PNG, WebP, BMP, ICO, PDF and WAV. Drop your file on a format and download. Nothing is uploaded.',
    h1: 'File converter',
    lead: 'Drop a file onto the format you want and download the result. Images, PDFs and audio files, converted right on your device.',
    steps: ['Drag your file onto a format segment, or tap the centre to choose a file.', 'Tap one of the formats that light up.', 'Press Download to save the converted file.'],
    faq: [
      ['Which conversions are supported?', 'Images (JPG, PNG, WebP, GIF, BMP, SVG, AVIF, ICO) to JPG, PNG, WebP, PDF, ICO or BMP; PDF to JPG or PNG, one image per page; and audio (MP3, M4A, OGG, FLAC, WAV) to WAV.'],
      ['Are my files uploaded?', 'No. The conversion runs in your browser on your device. Your file is never sent to GRIT or anyone else.'],
      ['Can I convert to MP3 or video formats?', 'Not yet. MP3 and video conversion are coming. For now you can turn any audio file your browser can play into WAV.'],
      ['What happens to transparency?', 'PNG, WebP and ICO keep it. JPG, BMP and PDFs made from JPG photos fill transparent areas with white.'],
    ],
    related: ['convert-image', 'pdf-to-jpg', 'jpg-to-pdf'], upgrade: studio('gritconvert', 'GritConvert') },

  // ---- PDF ------------------------------------------------------------------
  { slug: 'merge-pdf', cat: 'pdf', icon: 'i-file', name: 'Merge PDF',
    short: 'Combine several PDF files into one, in the order you choose.',
    title: 'Merge PDF Free: Combine PDF Files Online | GRIT',
    desc: 'Combine PDF files into one document for free. Drag to set the order, then download. Runs in your browser, so your files are never uploaded.',
    h1: 'Merge PDF files',
    lead: 'Combine several PDF files into a single document. Add your files, put them in order and download the merged PDF.',
    steps: ['Add two or more PDF files.', 'Drag them, or use the arrows, to set the order.', 'Press Merge PDF and save the file.'],
    faq: [
      ['Is it free to merge PDF files?', 'Yes. There is no sign-up, no watermark and no limit on how many times you use it.'],
      ['Are my PDF files uploaded?', 'No. The files are combined by your own browser on your device. Nothing is sent to GRIT or anyone else.'],
      ['Can I merge password-protected PDFs?', 'Not yet. Remove the password in your PDF reader first, then add the file here.'],
      ['Is there a file size limit?', 'There is no fixed limit. Very large files depend on your device\'s memory; most phones and computers handle files of a few hundred MB.'],
    ],
    related: ['split-pdf', 'compress-pdf', 'jpg-to-pdf'], upgrade: studio('gritpdf', 'GritPDF') },

  { slug: 'split-pdf', cat: 'pdf', icon: 'i-file', name: 'Split PDF',
    short: 'Pull out pages or split a PDF into separate files.',
    title: 'Split PDF Free: Extract Pages from a PDF Online | GRIT',
    desc: 'Split a PDF or extract the pages you need, for free. Choose page ranges or split every page. Works in your browser with no upload.',
    h1: 'Split PDF and extract pages',
    lead: 'Take the pages you need out of a PDF. Type page ranges to make one new file, or split every page into its own PDF.',
    steps: ['Add a PDF file.', 'Type the pages you want, like 1-3, 7, or choose Every page.', 'Press Split PDF and save the result.'],
    faq: [
      ['How do I extract specific pages from a PDF?', 'Type the page numbers and ranges, separated by commas, for example 1-3, 5, 9-10. You get one new PDF with just those pages.'],
      ['Can I split every page into its own file?', 'Yes. Choose Every page and you get a ZIP file with one PDF per page.'],
      ['Are my files uploaded?', 'No. The PDF is split by your browser on your device.'],
    ],
    related: ['merge-pdf', 'compress-pdf', 'pdf-to-jpg'], upgrade: studio('gritpdf', 'GritPDF') },

  { slug: 'compress-pdf', cat: 'pdf', icon: 'i-file', name: 'Compress PDF',
    short: 'Make a PDF smaller for email and upload forms.',
    title: 'Compress PDF Free: Reduce PDF File Size Online | GRIT',
    desc: 'Reduce PDF file size for free. Choose light compression that keeps text, or strong compression for scans. No upload, no sign-up, no watermark.',
    h1: 'Compress a PDF',
    lead: 'Make a PDF smaller so it fits email limits and upload forms. Pick how strong the compression should be and compare the size before you download.',
    steps: ['Add a PDF file.', 'Choose Light (keeps text selectable) or Strong (best for scans and photos).', 'Press Compress PDF, check the new size and save it.'],
    faq: [
      ['What is the difference between Light and Strong?', 'Light rewrites the file more efficiently and keeps text selectable and searchable. Strong turns each page into an optimised image, which shrinks scans and photo-heavy PDFs much more, but the text is no longer selectable.'],
      ['Will compressing a PDF lower the quality?', 'Light does not change how the pages look. Strong lowers image quality a little; you can choose the quality level before you compress.'],
      ['Are my files uploaded?', 'No. Compression runs in your browser on your device.'],
    ],
    related: ['merge-pdf', 'split-pdf', 'compress-image'], upgrade: studio('gritpdf', 'GritPDF') },

  { slug: 'pdf-to-jpg', cat: 'pdf', icon: 'i-file', name: 'PDF to JPG',
    short: 'Turn each PDF page into a JPG or PNG image.',
    title: 'PDF to JPG Free: Convert PDF Pages to Images | GRIT',
    desc: 'Convert PDF pages to JPG or PNG images for free. Choose the resolution, preview every page and download one or all. No upload needed.',
    h1: 'Convert PDF to JPG',
    lead: 'Turn every page of a PDF into an image. Choose JPG or PNG and the resolution, then download single pages or all of them as a ZIP.',
    steps: ['Add a PDF file.', 'Choose JPG or PNG and the quality.', 'Download a single page, or all pages as a ZIP.'],
    faq: [
      ['What resolution are the images?', 'Choose Standard (150 DPI), High (220 DPI) or Print (300 DPI). Higher settings give sharper, larger images.'],
      ['Can I convert just one page?', 'Yes. Every page has its own download button, or use Download all for a ZIP of every page.'],
      ['Are my files uploaded?', 'No. The pages are drawn by your browser on your device.'],
    ],
    related: ['jpg-to-pdf', 'compress-pdf', 'convert-image'], upgrade: studio('gritpdf', 'GritPDF') },

  { slug: 'jpg-to-pdf', cat: 'pdf', icon: 'i-file', name: 'Image to PDF',
    short: 'Combine JPG, PNG or WebP images into one PDF.',
    title: 'JPG to PDF Free: Convert Images to PDF Online | GRIT',
    desc: 'Convert JPG, PNG and WebP images to a PDF for free. Set the page size, margins and order, then download. Your images stay on your device.',
    h1: 'Convert images to PDF',
    lead: 'Put photos, scans and screenshots into one PDF. Choose the page size and margins, set the order and download.',
    steps: ['Add JPG, PNG or WebP images.', 'Set the order, page size and margins.', 'Press Create PDF and save it.'],
    faq: [
      ['Which image formats can I use?', 'JPG, PNG and WebP. Each image becomes one page.'],
      ['What page sizes are available?', 'A4, US Letter, or Fit, which makes each page exactly the size of its image.'],
      ['Are my images uploaded?', 'No. The PDF is made by your browser on your device.'],
    ],
    related: ['pdf-to-jpg', 'merge-pdf', 'compress-image'], upgrade: studio('gritpdf', 'GritPDF') },

  // ---- Image ----------------------------------------------------------------
  { slug: 'compress-image', cat: 'image', icon: 'i-theme', name: 'Compress Image',
    short: 'Shrink JPG, PNG and WebP files without visible loss.',
    title: 'Compress Image Free: Reduce JPG, PNG & WebP Size | GRIT',
    desc: 'Compress JPG, PNG and WebP images for free. Set the quality, compare before and after sizes and download. Many images at once, no upload.',
    h1: 'Compress images',
    lead: 'Make pictures smaller for websites, email and social media. Add one image or many, set the quality and see how much you save.',
    steps: ['Add one or more images.', 'Choose the output format and quality.', 'Download each image, or all of them as a ZIP.'],
    faq: [
      ['How much smaller will my images get?', 'Usually 40–80% for photos, depending on the original and the quality you choose. The new size is shown before you download.'],
      ['Which format should I choose?', 'WebP gives the smallest files and works on all modern websites. Choose JPG when you need it to open everywhere.'],
      ['Are my images uploaded?', 'No. They are compressed by your browser on your device.'],
    ],
    related: ['resize-image', 'convert-image', 'compress-pdf'], upgrade: studio('gritphoto', 'GritPhoto') },

  { slug: 'resize-image', cat: 'image', icon: 'i-theme', name: 'Resize Image',
    short: 'Change image dimensions in pixels or percent.',
    title: 'Resize Image Free: Change Image Size in Pixels | GRIT',
    desc: 'Resize images for free by pixels or percentage, with social media presets. Keeps the aspect ratio. Works in your browser with no upload.',
    h1: 'Resize images',
    lead: 'Change the width and height of your pictures. Type exact pixels, scale by percent, or pick a preset for Instagram, YouTube and more.',
    steps: ['Add one or more images.', 'Type a size, a percentage or choose a preset.', 'Download the resized images.'],
    faq: [
      ['Will resizing stretch my image?', 'Not while Keep proportions is on. Turn it off to set width and height separately.'],
      ['What sizes do the presets use?', 'Instagram post 1080×1080, Instagram story 1080×1920, YouTube thumbnail 1280×720, Facebook cover 820×312 and a 1920 px wide web image. Fixed-size presets crop to fill the frame from the centre.'],
      ['Are my images uploaded?', 'No. They are resized by your browser on your device.'],
    ],
    related: ['compress-image', 'convert-image', 'jpg-to-pdf'], upgrade: studio('gritphoto', 'GritPhoto') },

  { slug: 'convert-image', cat: 'converters', icon: 'i-theme', name: 'Convert Image',
    short: 'Convert between JPG, PNG and WebP.',
    title: 'Image Converter Free: JPG, PNG & WebP Online | GRIT',
    desc: 'Convert images between JPG, PNG and WebP for free: PNG to JPG, WebP to PNG, JPG to WebP and more. Batch convert in your browser, no upload.',
    h1: 'Convert images: JPG, PNG and WebP',
    lead: 'Change the file format of your pictures. Convert one image or a whole batch to JPG, PNG or WebP.',
    steps: ['Add images in JPG, PNG, WebP, GIF or BMP.', 'Choose JPG, PNG or WebP.', 'Download each file, or all of them as a ZIP.'],
    faq: [
      ['What happens to transparency when I convert to JPG?', 'JPG cannot store transparency, so see-through areas are filled with the background colour you choose (white by default).'],
      ['Can I convert WebP to PNG or JPG?', 'Yes. Add the WebP files and choose PNG or JPG.'],
      ['Are my images uploaded?', 'No. The conversion runs in your browser on your device.'],
    ],
    related: ['compress-image', 'resize-image', 'pdf-to-jpg'], upgrade: studio('gritconvert', 'GritConvert') },

  // ---- Calculators ----------------------------------------------------------
  { slug: 'profit-margin-calculator', cat: 'calculators', icon: 'i-grid', name: 'Profit Margin Calculator',
    short: 'Margin, markup and selling price from your costs.',
    title: 'Profit Margin Calculator: Margin, Markup & Price | GRIT',
    desc: 'Free profit margin calculator. Work out gross margin, markup and profit from cost and price, or find the selling price for the margin you want.',
    h1: 'Profit margin calculator',
    lead: 'Work out your profit, gross margin and markup from the cost and selling price. Or enter the margin you want and get the price to charge.',
    steps: ['Choose what you know: cost and price, or cost and target margin.', 'Type your numbers.', 'Read the profit, margin and markup instantly.'],
    faq: [
      ['What is the difference between margin and markup?', 'Margin is profit as a share of the selling price. Markup is profit as a share of the cost. A product that costs 60 and sells for 100 has a 40% margin and a 66.67% markup.'],
      ['How do I calculate profit margin?', 'Profit margin = (price − cost) ÷ price × 100. With a cost of 60 and a price of 100, the margin is 40 ÷ 100 = 40%.'],
      ['How do I find the price for a target margin?', 'Price = cost ÷ (1 − margin). For a cost of 60 and a 40% margin: 60 ÷ 0.6 = 100.'],
    ],
    related: ['percentage-calculator', 'loan-calculator', 'invoice-generator'], upgrade: studio('gritsheets', 'GritSheets') },

  { slug: 'percentage-calculator', cat: 'calculators', icon: 'i-grid', name: 'Percentage Calculator',
    short: 'Percent of a number, percentage change and more.',
    title: 'Percentage Calculator: % of, % Change, Increase | GRIT',
    desc: 'Free percentage calculator: find X% of a number, what percent one number is of another, and the percentage increase or decrease between two values.',
    h1: 'Percentage calculator',
    lead: 'Four everyday percentage sums in one place. Answers update as you type.',
    steps: ['Pick the line that matches your question.', 'Type the two numbers.', 'Read the answer, with the working shown.'],
    faq: [
      ['How do I calculate a percentage of a number?', 'Multiply the number by the percentage and divide by 100. 15% of 200 = 200 × 15 ÷ 100 = 30.'],
      ['How do I calculate percentage change?', 'Percentage change = (new − old) ÷ old × 100. From 80 to 100 is (100 − 80) ÷ 80 × 100 = 25% increase.'],
      ['How do I add a percentage to a number?', 'Multiply by 1 plus the percentage. 200 plus 15% = 200 × 1.15 = 230.'],
    ],
    related: ['profit-margin-calculator', 'loan-calculator', 'word-counter'], upgrade: studio('gritsheets', 'GritSheets') },

  { slug: 'loan-calculator', cat: 'calculators', next: 'automate', icon: 'i-grid', name: 'Loan & EMI Calculator',
    short: 'Monthly payment, total interest and schedule.',
    title: 'Loan & EMI Calculator: Monthly Payment & Interest | GRIT',
    desc: 'Free loan and EMI calculator. Find your monthly payment, total interest and total cost, with a full repayment schedule. Works for car, home and personal loans.',
    h1: 'Loan and EMI calculator',
    lead: 'See what a loan really costs. Enter the amount, interest rate and term to get the monthly payment (EMI), total interest and a full repayment schedule.',
    steps: ['Type the loan amount.', 'Type the yearly interest rate and the term.', 'Read the monthly payment and open the schedule.'],
    faq: [
      ['What is an EMI?', 'EMI stands for equated monthly instalment: the fixed amount you pay each month, which covers that month\'s interest and part of the loan itself.'],
      ['How is the monthly payment calculated?', 'EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r is the monthly interest rate (yearly rate ÷ 12 ÷ 100) and n is the number of months.'],
      ['Does this include fees or insurance?', 'No. It covers the loan and interest only. Ask your lender about processing fees, insurance and other charges.'],
    ],
    related: ['percentage-calculator', 'profit-margin-calculator', 'invoice-generator'], upgrade: studio('gritaccounts', 'GritAccounts') },

  // ---- Generators -----------------------------------------------------------
  { slug: 'qr-code-generator', cat: 'generators', next: 'build', icon: 'i-shape', name: 'QR Code Generator',
    short: 'QR codes for links, Wi-Fi, text, email and phone.',
    title: 'QR Code Generator Free: No Sign-Up, No Expiry | GRIT',
    desc: 'Make free QR codes for websites, Wi-Fi, text, email and phone numbers. Choose colours, download PNG or SVG. Static codes that never expire.',
    h1: 'QR code generator',
    lead: 'Make a QR code for a website, Wi-Fi network, text, email or phone number. Choose the colours and download a PNG or SVG.',
    steps: ['Choose the type and type the details.', 'Pick the colours and size.', 'Download PNG for screens or SVG for print.'],
    faq: [
      ['Do these QR codes expire?', 'No. They are static codes: the information is stored in the code itself, so they work forever and do not depend on any server.'],
      ['Can I use the QR codes commercially?', 'Yes. Use them on packaging, menus, flyers and ads. There is no watermark and no attribution needed.'],
      ['Which format should I download?', 'PNG is right for screens, documents and social media. SVG stays sharp at any size, so use it for print.'],
      ['Is my data sent anywhere?', 'No. The code is generated in your browser. GRIT never sees the link, Wi-Fi password or text you enter.'],
    ],
    related: ['color-palette-generator', 'invoice-generator', 'resize-image'], upgrade: studio('gritvector', 'GritVector') },

  { slug: 'invoice-generator', cat: 'generators', next: 'automate', icon: 'i-shape', name: 'Invoice Generator',
    short: 'Make a clean PDF invoice in a couple of minutes.',
    title: 'Free Invoice Generator: Make a PDF Invoice Online | GRIT',
    desc: 'Create a professional invoice and download it as a PDF for free. Add your logo, line items, tax and discount. No sign-up, no watermark, saved only on your device.',
    h1: 'Free invoice generator',
    lead: 'Fill in your details, add line items and download a clean PDF invoice. Your details are remembered on this device for next time.',
    steps: ['Add your business and client details.', 'Add line items, tax and any discount.', 'Press Download PDF.'],
    faq: [
      ['Is the invoice generator really free?', 'Yes. No sign-up, no watermark and no limit on invoices.'],
      ['Where are my invoice details saved?', 'Only in this browser on this device, so the form is filled in next time. Nothing is sent to GRIT. Use Clear to remove it.'],
      ['Can I add my logo and currency?', 'Yes. Add a PNG or JPG logo and choose from common currencies, or type your own currency symbol.'],
      ['Can I add tax?', 'Yes. Set a tax rate and a label, such as VAT or GST, and it is added to the total.'],
    ],
    related: ['profit-margin-calculator', 'qr-code-generator', 'merge-pdf'], upgrade: studio('gritaccounts', 'GritAccounts') },

  { slug: 'color-palette-generator', cat: 'generators', next: 'ui', icon: 'i-shape', name: 'Colour Palette Generator',
    short: 'Harmonious palettes with HEX, RGB and contrast checks.',
    title: 'Color Palette Generator: Harmonious Schemes Free | GRIT',
    desc: 'Generate colour palettes from a base colour: complementary, analogous, triadic and more. Lock colours, check contrast and copy HEX, RGB or CSS.',
    h1: 'Colour palette generator',
    lead: 'Generate a five-colour palette from any base colour or at random. Lock the colours you like, check text contrast and copy the codes.',
    steps: ['Pick a base colour and a harmony, or press Generate.', 'Lock the colours you want to keep.', 'Copy HEX values, CSS variables or download the palette.'],
    faq: [
      ['What do complementary, analogous and triadic mean?', 'They are colour harmonies based on the colour wheel. Complementary uses opposite colours, analogous uses neighbours and triadic uses three colours spaced evenly around the wheel.'],
      ['What does the contrast check show?', 'It shows whether white or black text on each colour meets the WCAG AA contrast ratio of 4.5:1 for readable body text.'],
      ['Can I export the palette?', 'Yes. Copy it as HEX codes or CSS custom properties, or download a PNG swatch image.'],
    ],
    related: ['qr-code-generator', 'convert-image', 'json-formatter'], upgrade: studio('gritvector', 'GritVector') },

  // ---- Text & developer -----------------------------------------------------
  { slug: 'json-formatter', cat: 'developer', icon: 'i-prompt', name: 'JSON Formatter',
    short: 'Format, validate and minify JSON.',
    title: 'JSON Formatter & Validator: Beautify or Minify | GRIT',
    desc: 'Free JSON formatter and validator. Beautify JSON with 2 or 4 spaces, minify it, sort keys and find errors with the exact line. Nothing you paste leaves your browser.',
    h1: 'JSON formatter and validator',
    lead: 'Paste JSON to format it, check it for errors or minify it. Errors show the line and column so you can fix them fast.',
    steps: ['Paste or drop your JSON.', 'Press Format, Minify or Sort keys.', 'Copy the result or download it as a .json file.'],
    faq: [
      ['Is my JSON sent to a server?', 'No. Formatting and validation run in your browser, so it is safe for API responses and config files.'],
      ['Why is my JSON invalid?', 'The most common causes are trailing commas, single quotes instead of double quotes, and keys without quotes. The error message points to the line and column.'],
      ['What does Sort keys do?', 'It orders the keys of every object alphabetically, which makes two JSON files easier to compare.'],
    ],
    related: ['word-counter', 'color-palette-generator', 'qr-code-generator'], upgrade: studio('gritcode', 'GritCode') },

  { slug: 'word-counter', cat: 'developer', next: 'skills', icon: 'i-prompt', name: 'Word Counter',
    short: 'Words, characters, sentences and reading time.',
    title: 'Word Counter: Words, Characters & Reading Time | GRIT',
    desc: 'Free word and character counter. Count words, characters with and without spaces, sentences and paragraphs, and see reading time and social post limits.',
    h1: 'Word and character counter',
    lead: 'Paste or type your text to count words, characters, sentences and paragraphs, with reading time and limits for common platforms.',
    steps: ['Paste or type your text.', 'Read the counts as you type.', 'Check the platform limits before you post.'],
    faq: [
      ['How is reading time calculated?', 'Reading time assumes 238 words per minute, the average silent reading speed for adults. Speaking time assumes 150 words per minute.'],
      ['Are spaces counted as characters?', 'Both counts are shown: characters with spaces and without spaces.'],
      ['Is my text saved or sent anywhere?', 'No. The counting happens in your browser and the text is not stored.'],
    ],
    related: ['json-formatter', 'percentage-calculator', 'invoice-generator'], upgrade: studio('gritwriter', 'GritWriter') },
];

export const toolHref = slug => `/free-tools/${slug}/`;
export const catHref = key => `/free-tools/${key}/`;
