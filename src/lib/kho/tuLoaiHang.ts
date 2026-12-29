import { dangSoIt } from './tieuDe'

// Các từ nói về món hàng, cách làm, người nhận hay lời rao chung, không nói về chủ đề của mẫu.
// Phần gợi ý chủ đề coi chúng như dấu ngắt: "Nurse Shirt, Nurse Gift" chỉ còn "nurse", "Floral Canvas Wall Art" chỉ còn "floral".
// Chỉ dùng cho GỢI Ý. Chủ đề người dùng tự gõ vẫn được chứa các từ này ("nurse shirt" là một chủ đề hợp lệ).
// Thấy từ nào cứ lọt vào gợi ý mà không phải chủ đề thì thêm vào đây.
const DANH_SACH = `
art artwork canvas print printing printable poster painting picture photo wall decor decoration decorative hanging sign plaque frame framed unframed stretched giclee mural tapestry banner flag panel
shirt tshirt tee top tank hoodie sweatshirt sweater crewneck pullover jacket jersey apparel clothing outfit onesie bodysuit romper hat cap beanie sock legging pajama sleeve zip neck pocket
mug cup tumbler glass bottle coaster ornament keychain magnet sticker decal blanket throw pillow cushion case cover tote bag pouch doormat mat rug apron towel puzzle notebook journal card candle jewelry necklace bracelet
embroidered embroidery engraved applique embossed sublimation handmade ceramic enamel acrylic wood wooden metal cotton comfort
gift present idea lover custom customized customizable personalized personalised unique best new cute cool funny great perfect beautiful amazing original quality high premium inspired style design designed designer graphic matching group
large small big huge extra oversized long short wide size sized mini square horizontal vertical panoramic color colour full front back
home house room living bedroom bathroom dining office kitchen interior
men women man woman unisex adult kid youth toddler him her his
svg png jpg pdf digital download file cut cricut clipart bundle vector instant
day date year name text logo famous ready made
my your you me we our us it is are be am was this that these those or not all at as have has do can will who what when so if but i
`

export const TU_LOAI_HANG: ReadonlySet<string> = new Set(DANH_SACH.trim().split(/\s+/).map(dangSoIt))
