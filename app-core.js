/* =========================================================
   UTT iPARK - CORE STATE, AUTH, RBAC, AUDIT & SHARED LAYOUT
   Lưu trữ tập trung bằng localStorage để mọi trang CN-01..CN-14
   đồng bộ tức thời khi demo. Khi ghép Spring Boot + SQL chỉ cần
   thay các hàm đọc/ghi DB bằng fetch('/api/...').
   ========================================================= */
(function () {
    const DB_KEY = 'utt_ipark_db_v1';
    const SESSION_KEY = 'utt_ipark_session_v1';
    const THEME_KEY = 'utt_ipark_theme';
    const LOCKOUT_KEY = 'utt_ipark_lockout_v1';
    const MAX_LOGIN_FAILS = 5;
    const LOCKOUT_SECONDS = 60;

    function pad(n) { return String(n).padStart(2, '0'); }
    function nowDate() {
        const d = new Date();
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
    function nowTime() {
        const d = new Date();
        return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    function nowDateTime() {
        const d = new Date();
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }
    function addDays(isoDate, days) {
        const d = new Date(isoDate + 'T00:00:00');
        d.setDate(d.getDate() + Number(days));
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
    function daysFromToday(isoDate) {
        if (!isoDate) return -999;
        const t = new Date(); t.setHours(0, 0, 0, 0);
        const x = new Date(isoDate + 'T00:00:00');
        return Math.round((x - t) / 86400000);
    }
    function formatDateVN(iso) {
        if (!iso) return '—';
        const clean = String(iso).slice(0, 10);
        const p = clean.split('-');
        return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
    }
    function money(v) { return Number(v || 0).toLocaleString('vi-VN') + 'đ'; }
    function normPlate(p) { return String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }
    function simpleHash(str) {
        let h = 2166136261;
        const s = 'UTT_IPARK_' + String(str || '');
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return 'h_' + (h >>> 0).toString(16);
    }

    function makePlateImage(plate, label, bgColor) {
        const bg = bgColor || '#1c3563';
        const safePlate = String(plate || 'KHONG-RO').replace(/[<>&'"]/g, '');
        const safeLabel = String(label || 'CAMERA').replace(/[<>&'"]/g, '');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="260" viewBox="0 0 480 260">
            <rect width="480" height="260" fill="${bg}"/>
            <rect x="0" y="0" width="480" height="38" fill="rgba(0,0,0,0.45)"/>
            <text x="16" y="24" fill="#fcd34d" font-family="Arial,sans-serif" font-size="14" font-weight="bold">${safeLabel}</text>
            <text x="464" y="24" fill="#e2e8f0" font-family="monospace" font-size="12" text-anchor="end">UTT iPark CAM</text>
            <rect x="90" y="84" width="300" height="110" rx="12" fill="#f8fafc" stroke="#0f172a" stroke-width="5"/>
            <rect x="100" y="94" width="280" height="90" rx="7" fill="none" stroke="#334155" stroke-width="1.5"/>
            <text x="240" y="150" fill="#0f172a" font-family="monospace" font-size="34" font-weight="bold" text-anchor="middle">${safePlate}</text>
            <text x="240" y="232" fill="#cbd5e1" font-family="Arial,sans-serif" font-size="12" text-anchor="middle">Ảnh mô phỏng OCR camera cổng</text>
        </svg>`;
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    function buildInitialSlots(zoneId, carCount, motorCount, ebikeCount) {
        const slots = [];
        for (let i = 1; i <= carCount; i++) slots.push({ id: `${zoneId}-O${pad(i)}`, zone: zoneId, type: 'Ô tô', nearGate: i <= 2, status: 'free', sessionId: null });
        for (let i = 1; i <= motorCount; i++) slots.push({ id: `${zoneId}-M${pad(i)}`, zone: zoneId, type: 'Xe máy', nearGate: i <= 4, status: 'free', sessionId: null });
        for (let i = 1; i <= ebikeCount; i++) slots.push({ id: `${zoneId}-E${pad(i)}`, zone: zoneId, type: 'Xe đạp điện', nearGate: i <= 2, status: 'free', sessionId: null });
        return slots;
    }

    function createSeedDB() {
        const today = nowDate();
        const yest = addDays(today, -1);
        const tenDaysAgo = addDays(today, -10);
        const twoDaysAgo = addDays(today, -2);
        const expSoon = addDays(today, 5);
        const expFar = addDays(today, 180);
        const expPast = addDays(today, -12);

        const slots = [
            ...buildInitialSlots('A', 6, 12, 4),
            ...buildInitialSlots('B', 4, 10, 6)
        ];

        const markSlot = (id, status, sessionId) => {
            const s = slots.find(x => x.id === id);
            if (s) { s.status = status; s.sessionId = sessionId || null; }
        };

        markSlot('A-O01', 'occupied', 'LS-1001');
        markSlot('A-O02', 'reserved', null);
        markSlot('A-M01', 'occupied', 'LS-1002');
        markSlot('A-M02', 'occupied', 'LS-1003');
        markSlot('A-M12', 'maintenance', null);
        markSlot('B-E01', 'occupied', 'LS-1004');
        markSlot('B-M01', 'occupied', 'LS-1005');
        markSlot('B-O04', 'maintenance', null);

        return {
            settings: {
                dayPrice: { 'Xe máy': 3000, 'Ô tô': 20000, 'Xe đạp điện': 2000 },
                nightPrice: { 'Xe máy': 5000, 'Ô tô': 30000, 'Xe đạp điện': 3000 },
                overnightPrice: { 'Xe máy': 10000, 'Ô tô': 50000, 'Xe đạp điện': 6000 },
                monthlyPrice: { 'Sinh viên': 60000, 'Giảng viên': 80000, 'Cán bộ': 80000 },
                carMonthlyMultiplier: 5,
                lostCardFee: 50000,
                zones: [
                    { id: 'A', name: 'Khu A (Cổng chính)', desc: 'Ưu tiên ô tô, xe máy sinh viên & giảng viên', car: 6, motor: 12, ebike: 4 },
                    { id: 'B', name: 'Khu B (Nhà đa năng)', desc: 'Khu mở rộng, xe máy điện & xe đạp điện', car: 4, motor: 10, ebike: 6 }
                ],
                nearFullPct: 80,
                renewWarnDays: 7,
                overdueDays: 7
            },
            accounts: [
                { id: 'U-ADMIN', code: 'AD001', email: 'admin@utt.edu.vn', passwordHash: simpleHash('admin123'), name: 'Quản trị viên UTT', initials: 'AD', dept: 'Phòng Hành chính - QT', role: 'ADMIN', status: 'active' },
                { id: 'U-GUARD1', code: 'BV001', email: 'baove@utt.edu.vn', passwordHash: simpleHash('baove123'), name: 'Nguyễn Văn Bảo', initials: 'VB', dept: 'Tổ Bảo vệ - Ca sáng', role: 'STAFF', status: 'active' },
                { id: 'U-SV1', code: '76DCHT2201', email: 'thang.kd@utt.edu.vn', passwordHash: simpleHash('123456'), name: 'Khương Đức Thắng', initials: 'ĐT', dept: 'Lớp 76DCHT22 · UTT', role: 'USER', status: 'active' },
                { id: 'U-SV2', code: '76DCHT2202', email: 'b.tran@utt.edu.vn', passwordHash: simpleHash('123456'), name: 'Trần Thị B', initials: 'TB', dept: 'Lớp 76DCHT21 · UTT', role: 'USER', status: 'active' }
            ],
            owners: [
                { id: 'O-1', userId: 'U-SV1', name: 'Khương Đức Thắng', code: '76DCHT2201', unit: 'Lớp 76DCHT22', phone: '0987654321', email: 'thang.kd@utt.edu.vn', group: 'Sinh viên' },
                { id: 'O-2', userId: null, name: 'Nguyễn Văn A', code: 'GV1023', unit: 'Khoa CNTT', phone: '0912345678', email: 'a.nguyen@utt.edu.vn', group: 'Giảng viên' },
                { id: 'O-3', userId: 'U-SV2', name: 'Trần Thị B', code: '76DCHT2202', unit: 'Lớp 76DCHT21', phone: '0933445566', email: 'b.tran@utt.edu.vn', group: 'Sinh viên' },
                { id: 'O-4', userId: null, name: 'Lê Minh C', code: 'CB0089', unit: 'Phòng Đào tạo', phone: '0904112233', email: 'c.le@utt.edu.vn', group: 'Cán bộ' }
            ],
            vehicles: [
                { id: 'V-1', ownerId: 'O-2', plate: '29A-123.45', type: 'Ô tô', brand: 'Toyota Vios', color: 'Trắng', rfid: '04:A3:7F:2B:91', cardLocked: false, photo: '' },
                { id: 'V-2', ownerId: 'O-3', plate: '30F-567.89', type: 'Ô tô', brand: 'Mazda 3', color: 'Đỏ', rfid: '04:11:C8:5D:02', cardLocked: false, photo: '' },
                { id: 'V-3', ownerId: 'O-1', plate: '29H1-684.21', type: 'Xe máy', brand: 'Yamaha Exciter 155', color: 'Xanh GP', rfid: '04:7E:30:AA:15', cardLocked: false, photo: '' },
                { id: 'V-4', ownerId: 'O-1', plate: '88B1-412.09', type: 'Xe đạp điện', brand: 'VinFast Evo', color: 'Trắng', rfid: '04:8F:0C:4B:57', cardLocked: false, photo: '' },
                { id: 'V-5', ownerId: 'O-4', plate: '29B1-778.12', type: 'Xe máy', brand: 'Honda SH Mode', color: 'Xám', rfid: '04:22:9B:10:6D', cardLocked: false, photo: '' },
                { id: 'V-6', ownerId: 'O-4', plate: '29E1-999.88', type: 'Xe máy', brand: 'Honda Wave', color: 'Đen', rfid: '04:DE:AD:00:01', cardLocked: true, photo: '' }
            ],
            blacklist: [
                { id: 'BL-1', plate: '29E1-999.88', rfid: '04:DE:AD:00:01', reason: 'Cố tình vượt barrier, chưa hoàn tất phí phạt kỳ trước', appliedDate: addDays(today, -15), active: true }
            ],
            tickets: [
                { id: 'TK-1', ownerId: 'O-2', vehicleId: 'V-1', plate: '29A-123.45', rfid: '04:A3:7F:2B:91', group: 'Giảng viên', pkg: '1 năm', startDate: addDays(today, -100), endDate: expFar, fee: 4800000, status: 'Còn hạn', note: 'Đăng ký tại quầy' },
                { id: 'TK-2', ownerId: 'O-1', vehicleId: 'V-3', plate: '29H1-684.21', rfid: '04:7E:30:AA:15', group: 'Sinh viên', pkg: '1 tháng', startDate: addDays(today, -25), endDate: expSoon, fee: 60000, status: 'Sắp hết hạn', note: 'Sắp đến hạn gia hạn' },
                { id: 'TK-3', ownerId: 'O-1', vehicleId: 'V-4', plate: '88B1-412.09', rfid: '04:8F:0C:4B:57', group: 'Sinh viên', pkg: '3 tháng', startDate: today, endDate: addDays(today, 90), fee: 165000, status: 'Chờ duyệt', note: 'Yêu cầu online từ Cổng cá nhân (CN-13)' },
                { id: 'TK-4', ownerId: 'O-3', vehicleId: 'V-2', plate: '30F-567.89', rfid: '04:11:C8:5D:02', group: 'Sinh viên', pkg: '1 tháng', startDate: addDays(today, -42), endDate: expPast, fee: 300000, status: 'Hết hạn', note: 'Cần gia hạn mới' },
                { id: 'TK-5', ownerId: 'O-4', vehicleId: 'V-5', plate: '29B1-778.12', rfid: '04:22:9B:10:6D', group: 'Cán bộ', pkg: 'Học kỳ', startDate: addDays(today, -20), endDate: addDays(today, 130), fee: 380000, status: 'Còn hạn', note: '' }
            ],
            slots,
            sessions: [
                {
                    id: 'LS-1001', plate: '29A-123.45', rfid: '04:A3:7F:2B:91', ownerId: 'O-2', ownerName: 'Nguyễn Văn A', vehicleType: 'Ô tô',
                    zone: 'A', slotId: 'A-O01', inTime: `${today} 07:15`, outTime: '', durationMin: 0, ticketType: 'Vé tháng', fee: 0,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đang gửi', shiftId: 'CA-1', ocrNote: '',
                    imgIn: makePlateImage('29A-123.45', `VÀO ${today} 07:15`, '#1c3563'), imgOut: ''
                },
                {
                    id: 'LS-1002', plate: '29H1-684.21', rfid: '04:7E:30:AA:15', ownerId: 'O-1', ownerName: 'Khương Đức Thắng', vehicleType: 'Xe máy',
                    zone: 'A', slotId: 'A-M01', inTime: `${today} 07:28`, outTime: '', durationMin: 0, ticketType: 'Vé tháng', fee: 0,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đang gửi', shiftId: 'CA-1', ocrNote: '',
                    imgIn: makePlateImage('29H1-684.21', `VÀO ${today} 07:28`, '#1c3563'), imgOut: ''
                },
                {
                    id: 'LS-1003', plate: '29B1-901.11', rfid: '04:77:41:2C:88', ownerId: null, ownerName: 'Khách vãng lai', vehicleType: 'Xe máy',
                    zone: 'A', slotId: 'A-M02', inTime: `${tenDaysAgo} 18:10`, outTime: '', durationMin: 0, ticketType: 'Vé lượt', fee: 0,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đang gửi', shiftId: 'CA-2', ocrNote: 'Cần kiểm tra xe gửi dài ngày',
                    imgIn: makePlateImage('29B1-901.11', `VÀO ${tenDaysAgo} 18:10`, '#7c2d12'), imgOut: ''
                },
                {
                    id: 'LS-1004', plate: '88B1-412.09', rfid: '04:8F:0C:4B:57', ownerId: 'O-1', ownerName: 'Khương Đức Thắng', vehicleType: 'Xe đạp điện',
                    zone: 'B', slotId: 'B-E01', inTime: `${today} 08:05`, outTime: '', durationMin: 0, ticketType: 'Vé lượt', fee: 0,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đang gửi', shiftId: 'CA-1', ocrNote: '',
                    imgIn: makePlateImage('88B1-412.09', `VÀO ${today} 08:05`, '#1c3563'), imgOut: ''
                },
                {
                    id: 'LS-1005', plate: '29B1-778.12', rfid: '04:22:9B:10:6D', ownerId: 'O-4', ownerName: 'Lê Minh C', vehicleType: 'Xe máy',
                    zone: 'B', slotId: 'B-M01', inTime: `${today} 07:40`, outTime: '', durationMin: 0, ticketType: 'Vé tháng', fee: 0,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đang gửi', shiftId: 'CA-1', ocrNote: '',
                    imgIn: makePlateImage('29B1-778.12', `VÀO ${today} 07:40`, '#1c3563'), imgOut: ''
                },
                {
                    id: 'LS-0998', plate: '30F-567.89', rfid: '04:11:C8:5D:02', ownerId: 'O-3', ownerName: 'Trần Thị B', vehicleType: 'Ô tô',
                    zone: 'A', slotId: 'A-O03', inTime: `${today} 06:55`, outTime: `${today} 10:20`, durationMin: 205, ticketType: 'Vé lượt', fee: 20000,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đã ra', shiftId: 'CA-1', ocrNote: '',
                    imgIn: makePlateImage('30F-567.89', `VÀO ${today} 06:55`, '#1c3563'),
                    imgOut: makePlateImage('30F-567.89', `RA ${today} 10:20`, '#14532d')
                },
                {
                    id: 'LS-0997', plate: '29C1-456.78', rfid: '04:99:1A:3B:12', ownerId: null, ownerName: 'Khách vãng lai', vehicleType: 'Xe máy',
                    zone: 'B', slotId: 'B-M03', inTime: `${today} 08:12`, outTime: `${today} 11:30`, durationMin: 198, ticketType: 'Vé lượt', fee: 3000,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đã ra', shiftId: 'CA-1', ocrNote: '',
                    imgIn: makePlateImage('29C1-456.78', `VÀO ${today} 08:12`, '#1c3563'),
                    imgOut: makePlateImage('29C1-456.78', `RA ${today} 11:30`, '#14532d')
                },
                {
                    id: 'LS-0996', plate: '29H1-684.21', rfid: '04:7E:30:AA:15', ownerId: 'O-1', ownerName: 'Khương Đức Thắng', vehicleType: 'Xe máy',
                    zone: 'A', slotId: 'A-M05', inTime: `${yest} 13:00`, outTime: `${yest} 17:15`, durationMin: 255, ticketType: 'Vé tháng', fee: 0,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đã ra', shiftId: 'CA-2', ocrNote: '',
                    imgIn: makePlateImage('29H1-684.21', `VÀO ${yest} 13:00`, '#1c3563'),
                    imgOut: makePlateImage('29H1-684.21', `RA ${yest} 17:15`, '#14532d')
                },
                {
                    id: 'LS-0995', plate: '30G-112.90', rfid: '04:55:21:AA:09', ownerId: null, ownerName: 'Khách vãng lai', vehicleType: 'Ô tô',
                    zone: 'A', slotId: 'A-O04', inTime: `${yest} 14:10`, outTime: `${yest} 19:20`, durationMin: 310, ticketType: 'Vé lượt', fee: 30000,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đã ra', shiftId: 'CA-2', ocrNote: '',
                    imgIn: makePlateImage('30G-112.90', `VÀO ${yest} 14:10`, '#1c3563'),
                    imgOut: makePlateImage('30G-112.90', `RA ${yest} 19:20`, '#14532d')
                },
                {
                    id: 'LS-0994', plate: '29D1-889.01', rfid: '04:12:44:7F:19', ownerId: null, ownerName: 'Khách vãng lai', vehicleType: 'Xe máy',
                    zone: 'B', slotId: 'B-M06', inTime: `${twoDaysAgo} 09:10`, outTime: `${twoDaysAgo} 16:40`, durationMin: 450, ticketType: 'Vé lượt', fee: 3000,
                    staffName: 'Nguyễn Văn Bảo', status: 'Đã ra', shiftId: 'CA-1', ocrNote: '',
                    imgIn: makePlateImage('29D1-889.01', `VÀO ${twoDaysAgo} 09:10`, '#1c3563'),
                    imgOut: makePlateImage('29D1-889.01', `RA ${twoDaysAgo} 16:40`, '#14532d')
                }
            ],
            payments: [
                { id: 'BL-202612-001', date: `${today} 10:20`, refType: 'Vé lượt', refId: 'LS-0998', ownerId: 'O-3', plate: '30F-567.89', vehicleType: 'Ô tô', zone: 'A', timeRange: '06:55 → 10:20', unitPrice: 20000, amount: 20000, method: 'Chuyển khoản QR', cashGiven: 0, change: 0, status: 'Đã thanh toán', staffName: 'Nguyễn Văn Bảo', shiftId: 'CA-1' },
                { id: 'BL-202612-002', date: `${today} 11:30`, refType: 'Vé lượt', refId: 'LS-0997', ownerId: null, plate: '29C1-456.78', vehicleType: 'Xe máy', zone: 'B', timeRange: '08:12 → 11:30', unitPrice: 3000, amount: 3000, method: 'Tiền mặt', cashGiven: 10000, change: 7000, status: 'Đã thanh toán', staffName: 'Nguyễn Văn Bảo', shiftId: 'CA-1' },
                { id: 'BL-202612-003', date: `${yest} 19:20`, refType: 'Vé lượt', refId: 'LS-0995', ownerId: null, plate: '30G-112.90', vehicleType: 'Ô tô', zone: 'A', timeRange: '14:10 → 19:20', unitPrice: 30000, amount: 30000, method: 'Chuyển khoản QR', cashGiven: 0, change: 0, status: 'Đã thanh toán', staffName: 'Nguyễn Văn Bảo', shiftId: 'CA-2' },
                { id: 'BL-202612-004', date: `${twoDaysAgo} 16:40`, refType: 'Vé lượt', refId: 'LS-0994', ownerId: null, plate: '29D1-889.01', vehicleType: 'Xe máy', zone: 'B', timeRange: '09:10 → 16:40', unitPrice: 3000, amount: 3000, method: 'Tiền mặt', cashGiven: 5000, change: 2000, status: 'Đã thanh toán', staffName: 'Nguyễn Văn Bảo', shiftId: 'CA-1' },
                { id: 'BL-202612-005', date: `${addDays(today, -25)} 08:40`, refType: 'Vé tháng', refId: 'TK-2', ownerId: 'O-1', plate: '29H1-684.21', vehicleType: 'Xe máy', zone: 'A', timeRange: '1 tháng', unitPrice: 60000, amount: 60000, method: 'Chuyển khoản QR', cashGiven: 0, change: 0, status: 'Đã thanh toán', staffName: 'Quản trị viên UTT', shiftId: 'CA-1' },
                { id: 'BL-202612-006', date: `${today} 08:15`, refType: 'Vé tháng', refId: 'TK-3', ownerId: 'O-1', plate: '88B1-412.09', vehicleType: 'Xe đạp điện', zone: 'B', timeRange: '3 tháng', unitPrice: 165000, amount: 165000, method: 'Chuyển khoản QR', cashGiven: 0, change: 0, status: 'Chờ thanh toán', staffName: 'Cổng online', shiftId: 'CA-1' }
            ],
            incidents: [
                { id: 'SC-001', date: `${today} 09:05`, type: 'Xe gửi quá hạn / bỏ quên', plate: '29B1-901.11', rfid: '04:77:41:2C:88', sessionId: 'LS-1003', fee: 0, status: 'Đang xử lý', handler: 'Nguyễn Văn Bảo', note: 'Xe đỗ ở Khu A-M02 quá 7 ngày, đang thông báo tìm chủ xe.', evidence: '' },
                { id: 'SC-002', date: `${yest} 15:40`, type: 'Biển số không khớp / Quẹt trùng thẻ', plate: '30G-112.90', rfid: '04:55:21:AA:09', sessionId: 'LS-0995', fee: 0, status: 'Đã xử lý', handler: 'Quản trị viên UTT', note: 'Camera bị chói nắng đọc nhầm ký tự 0 thành D; đã xác minh giấy tờ xe và duyệt ngoại lệ.', evidence: '' }
            ],
            shifts: [
                { id: 'CA-1', name: 'Ca sáng (06:30 - 13:30)', staff: 'Nguyễn Văn Bảo', date: today, expectedCash: 3000, actualCash: 3000, expectedQR: 20000, actualQR: 20000, status: 'Đang mở', note: 'Ca trực hiện tại' },
                { id: 'CA-2', name: 'Ca chiều (13:30 - 21:00)', staff: 'Nguyễn Văn Bảo', date: yest, expectedCash: 0, actualCash: 0, expectedQR: 30000, actualQR: 30000, status: 'Đã chốt', note: 'Đã đối chiếu khớp 100%' }
            ],
            auditLogs: [
                { id: 'AL-1', time: `${yest} 15:42:10`, actor: 'Quản trị viên UTT (ADMIN)', action: 'Duyệt ngoại lệ mở rào', target: 'SC-002 / LS-0995', diff: 'Trạng thái: Tạm chặn → Đã xử lý (Camera chói nắng)' },
                { id: 'AL-2', time: `${addDays(today, -3)} 10:12:04`, actor: 'Quản trị viên UTT (ADMIN)', action: 'Cập nhật bảng giá vé lượt', target: 'Cấu hình bảng giá', diff: 'Ô tô ban ngày: 15.000đ → 20.000đ' }
            ],
            feedbacks: [
                { id: 'FB-1', date: `${yest} 09:15`, name: 'Nguyễn Minh Quân', role: '76DCHT22', contact: '', rating: 5, type: 'Đánh giá trải nghiệm', features: ['Sơ đồ bãi đỗ & Tìm chỗ trống', 'Cổng tiện ích cá nhân'], content: 'Xem chỗ trống trên điện thoại rất gọn, dễ tìm vị trí trước giờ vào ca sáng.' },
                { id: 'FB-2', date: `${twoDaysAgo} 16:40`, name: 'Trần Thu Hà', role: '76DCHT21', contact: 'ha.tran@utt.edu.vn', rating: 4, type: 'Đề xuất cải tiến', features: ['Đăng ký & Gia hạn vé tháng', 'Lịch sử & Biên lai'], content: 'Nên thêm bộ lọc theo tuần ở cổng cá nhân và nhắc hạn sớm qua email.' },
                { id: 'FB-3', date: `${addDays(today, -4)} 14:20`, name: 'Lê Hoàng Nam', role: 'Giảng viên', contact: '', rating: 5, type: 'Đánh giá trải nghiệm', features: ['Quản lý xe vào / ra', 'Hướng dẫn & FAQ'], content: 'So khớp 2 ảnh lúc vào/ra và nút báo mất thẻ khẩn cấp rất thực tế.' }
            ]
        };
    }

    function loadDB() {
        try {
            const raw = localStorage.getItem(DB_KEY);
            if (!raw) {
                const seed = createSeedDB();
                localStorage.setItem(DB_KEY, JSON.stringify(seed));
                return seed;
            }
            return JSON.parse(raw);
        } catch {
            return createSeedDB();
        }
    }

    function saveDB(db) {
        try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch {}
    }

    function resetDB() {
        const seed = createSeedDB();
        saveDB(seed);
        return seed;
    }

    function getSession() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return null;
            const sess = JSON.parse(raw);
            const db = loadDB();
            const acc = db.accounts.find(a => a.id === sess.userId);
            if (!acc || acc.status !== 'active') {
                localStorage.removeItem(SESSION_KEY);
                return null;
            }
            return { userId: acc.id, code: acc.code, email: acc.email, name: acc.name, initials: acc.initials, dept: acc.dept, role: acc.role };
        } catch { return null; }
    }

    function setSession(acc) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: acc.id, loginAt: nowDateTime() }));
    }
    function clearSession() { localStorage.removeItem(SESSION_KEY); }

    function getLockoutState() {
        try { return JSON.parse(localStorage.getItem(LOCKOUT_KEY)) || { fails: 0, lockedUntil: 0 }; }
        catch { return { fails: 0, lockedUntil: 0 }; }
    }
    function setLockoutState(st) { localStorage.setItem(LOCKOUT_KEY, JSON.stringify(st)); }

    function attemptLogin(identifier, password) {
        const st = getLockoutState();
        const nowMs = Date.now();
        if (st.lockedUntil && st.lockedUntil > nowMs) {
            const rem = Math.ceil((st.lockedUntil - nowMs) / 1000);
            return { ok: false, error: `Bạn đã nhập sai quá ${MAX_LOGIN_FAILS} lần. Vui lòng thử lại sau ${rem} giây.`, lockedSec: rem };
        }
        const db = loadDB();
        const q = String(identifier || '').trim().toLowerCase();
        const acc = db.accounts.find(a => a.email.toLowerCase() === q || a.code.toLowerCase() === q);
        if (!acc || acc.passwordHash !== simpleHash(password)) {
            const fails = (st.fails || 0) + 1;
            if (fails >= MAX_LOGIN_FAILS) {
                setLockoutState({ fails, lockedUntil: nowMs + LOCKOUT_SECONDS * 1000 });
                return { ok: false, error: `Nhập sai ${MAX_LOGIN_FAILS} lần liên tiếp. Đã tạm khóa đăng nhập ${LOCKOUT_SECONDS} giây.`, lockedSec: LOCKOUT_SECONDS };
            }
            setLockoutState({ fails, lockedUntil: 0 });
            return { ok: false, error: `Thông tin đăng nhập không đúng (lần sai ${fails}/${MAX_LOGIN_FAILS}).` };
        }
        if (acc.status !== 'active') {
            return { ok: false, error: 'Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.' };
        }
        setLockoutState({ fails: 0, lockedUntil: 0 });
        setSession(acc);
        return { ok: true, user: getSession() };
    }

    function logAudit(action, target, diff, actorOverride) {
        const db = loadDB();
        const u = getSession();
        const actor = actorOverride || (u ? `${u.name} (${u.role})` : 'Hệ thống');
        db.auditLogs.unshift({
            id: 'AL-' + Date.now(),
            time: nowDateTime(),
            actor,
            action,
            target,
            diff
        });
        saveDB(db);
    }

    const MODULES = [
        { key: 'dashboard', group: 'Hệ thống', title: 'Tổng quan (Dashboard)', desc: 'Banner UTT iPark, chỉ số KPI thời gian thực và lối tắt các phân hệ.', icon: 'fa-gauge-high', color: 'icon-blue', href: 'dashboard.html', roles: ['ADMIN', 'STAFF', 'USER'] },
        { key: 'checkin', group: 'Vận hành bãi đỗ', title: 'Quản lý xe vào / ra', desc: 'Quét thẻ RFID, OCR biển số, kiểm tra danh sách đen, đối chiếu ảnh vào–ra.', icon: 'fa-car-side', color: 'icon-orange', href: 'checkin-checkout.html', roles: ['ADMIN', 'STAFF'] },
        { key: 'map', group: 'Vận hành bãi đỗ', title: 'Sơ đồ bãi đỗ', desc: 'Trực quan Khu A / B với 4 màu trạng thái, tìm chỗ trống gần cổng.', icon: 'fa-map-location-dot', color: 'icon-cyan', href: 'map.html', roles: ['ADMIN', 'STAFF', 'USER'] },
        { key: 'history', group: 'Vận hành bãi đỗ', title: 'Lịch sử & Nhật ký ra vào', desc: 'Tra cứu đa điều kiện, xem cặp ảnh đối chiếu và xuất Excel / CSV.', icon: 'fa-clock-rotate-left', color: 'icon-slate', href: 'history.html', roles: ['ADMIN', 'STAFF'] },
        { key: 'payments', group: 'Vận hành bãi đỗ', title: 'Thanh toán & Biên lai', desc: 'Tiền mặt tính tiền thừa, QR động, in biên lai điện tử và chốt quỹ ca.', icon: 'fa-receipt', color: 'icon-green', href: 'payments.html', roles: ['ADMIN', 'STAFF'] },
        { key: 'tickets', group: 'Vận hành bãi đỗ', title: 'Đăng ký & Quản lý vé tháng', desc: 'Đăng ký tại quầy, duyệt yêu cầu online, gia hạn, tạm khóa và cấp lại thẻ.', icon: 'fa-ticket', color: 'icon-purple', href: 'tickets.html', roles: ['ADMIN', 'STAFF'] },
        { key: 'vehicles', group: 'Đối tượng & Sự cố', title: 'Phương tiện & Chủ xe', desc: 'Quản lý SV/GV/CB, nhiều xe trên một chủ xe và Danh sách đen (Blacklist).', icon: 'fa-motorcycle', color: 'icon-blue', href: 'vehicles.html', roles: ['ADMIN', 'STAFF'] },
        { key: 'incidents', group: 'Đối tượng & Sự cố', title: 'Xử lý sự cố & Cảnh báo', desc: 'Mất thẻ, lệch biển số, cảnh báo bãi đầy và xe gửi quá hạn/bỏ quên.', icon: 'fa-triangle-exclamation', color: 'icon-red', href: 'incidents.html', roles: ['ADMIN', 'STAFF'] },
        { key: 'reports', group: 'Quản trị & Thống kê', title: 'Thống kê & Doanh thu', desc: 'Biểu đồ lưu lượng theo giờ cao điểm, doanh thu vé lượt/tháng, xuất báo cáo.', icon: 'fa-chart-line', color: 'icon-green', href: 'reports.html', roles: ['ADMIN', 'STAFF'] },
        { key: 'settings', group: 'Quản trị & Thống kê', title: 'Cấu hình, Tài khoản & Audit log', desc: 'Bảng giá, thông số bãi, ca trực, quản lý tài khoản và nhật ký chỉ đọc.', icon: 'fa-gear', color: 'icon-slate', href: 'settings.html', roles: ['ADMIN'] },
        { key: 'portal', group: 'Người dùng & Hỗ trợ', title: 'Cổng tiện ích cá nhân', desc: 'Xem chỗ trống trên di động, xe liên kết, vé tháng, biên lai và báo mất thẻ.', icon: 'fa-mobile-screen-button', color: 'icon-orange', href: 'portal.html', roles: ['ADMIN', 'STAFF', 'USER'] },
        { key: 'support', group: 'Người dùng & Hỗ trợ', title: 'Hướng dẫn & Đánh giá', desc: 'FAQ, 2 video hướng dẫn, khảo sát góp ý và trang tổng hợp cho Admin.', icon: 'fa-circle-question', color: 'icon-cyan', href: 'support.html', roles: ['ADMIN', 'STAFF', 'USER'] }
    ];

    function roleLabel(role) {
        if (role === 'ADMIN') return 'Quản trị viên';
        if (role === 'STAFF') return 'Vận hành / Bảo vệ';
        return 'Sinh viên / GV / CB';
    }

    function getNotifications(db, user) {
        const list = [];
        const pctWarn = db.settings.nearFullPct || 80;
        db.settings.zones.forEach(z => {
            const zSlots = db.slots.filter(s => s.zone === z.id && s.status !== 'maintenance');
            const occ = zSlots.filter(s => s.status === 'occupied').length;
            const total = zSlots.length || 1;
            const pct = Math.round((occ / total) * 100);
            if (pct >= 100) list.push({ level: 'danger', icon: 'fa-square-parking', title: `${z.name} đã ĐẦY (${occ}/${total})`, sub: 'Điều phối xe sang khu vực khác', href: 'map.html' });
            else if (pct >= pctWarn) list.push({ level: 'warning', icon: 'fa-square-parking', title: `${z.name} sắp đầy (${pct}%)`, sub: `Còn trống ${total - occ} ô khả dụng`, href: 'map.html' });
        });

        if (user && (user.role === 'ADMIN' || user.role === 'STAFF')) {
            const pendingTk = db.tickets.filter(t => t.status === 'Chờ duyệt').length;
            if (pendingTk > 0) list.push({ level: 'info', icon: 'fa-ticket', title: `${pendingTk} yêu cầu vé tháng chờ duyệt`, sub: 'Gửi từ Cổng tiện ích cá nhân', href: 'tickets.html' });
            const openInc = db.incidents.filter(i => i.status !== 'Đã xử lý').length;
            if (openInc > 0) list.push({ level: 'danger', icon: 'fa-triangle-exclamation', title: `${openInc} sự cố chưa xử lý xong`, sub: 'Kiểm tra và lập biên bản', href: 'incidents.html' });
            const warnDays = db.settings.renewWarnDays || 7;
            const expSoon = db.tickets.filter(t => (t.status === 'Còn hạn' || t.status === 'Sắp hết hạn') && daysFromToday(t.endDate) >= 0 && daysFromToday(t.endDate) <= warnDays).length;
            if (expSoon > 0) list.push({ level: 'warning', icon: 'fa-clock', title: `${expSoon} vé tháng sắp hết hạn`, sub: `Trong vòng ${warnDays} ngày tới`, href: 'tickets.html' });
            const overdueDays = db.settings.overdueDays || 7;
            const overdueCount = db.sessions.filter(s => s.status === 'Đang gửi' && Math.abs(daysFromToday(String(s.inTime).slice(0, 10))) >= overdueDays).length;
            if (overdueCount > 0) list.push({ level: 'danger', icon: 'fa-car-burst', title: `${overdueCount} xe gửi quá hạn (>${overdueDays} ngày)`, sub: 'Xem tại mục Xử lý sự cố', href: 'incidents.html' });
        } else if (user) {
            const myOwner = db.owners.find(o => o.userId === user.userId);
            if (myOwner) {
                const myExp = db.tickets.filter(t => t.ownerId === myOwner.id && daysFromToday(t.endDate) >= 0 && daysFromToday(t.endDate) <= (db.settings.renewWarnDays || 7));
                myExp.forEach(t => list.push({ level: 'warning', icon: 'fa-ticket', title: `Vé tháng ${t.plate} sắp hết hạn`, sub: `Hết hạn ngày ${formatDateVN(t.endDate)}`, href: 'portal.html' }));
                const myPending = db.tickets.filter(t => t.ownerId === myOwner.id && t.status === 'Chờ duyệt').length;
                if (myPending) list.push({ level: 'info', icon: 'fa-hourglass-half', title: `Bạn có ${myPending} vé tháng đang chờ duyệt`, sub: 'Kiểm tra tại Cổng cá nhân', href: 'portal.html' });
            }
        }
        return list;
    }

    function applyThemeFromStorage() {
        const t = localStorage.getItem(THEME_KEY) || 'light';
        document.documentElement.setAttribute('data-theme', t);
        return t;
    }

    function toast(msg, type = 'info') {
        let wrap = document.getElementById('iparkToastWrap');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.id = 'iparkToastWrap';
            wrap.className = 'toast-wrap';
            document.body.appendChild(wrap);
        }
        const el = document.createElement('div');
        el.className = 'toast ' + type;
        el.textContent = msg;
        wrap.appendChild(el);
        setTimeout(() => el.remove(), 3600);
    }

    function exportCSV(filename, headers, rows) {
        const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [headers.map(cell).join(','), ...rows.map(r => r.map(cell).join(','))];
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        downloadBlob(blob, filename);
    }

    function exportExcelHTML(filename, title, headers, rows) {
        const ths = headers.map(h => `<th style="background:#1c3563;color:#fff;padding:6px 10px;border:1px solid #cbd5e1;">${esc(h)}</th>`).join('');
        const trs = rows.map(r => `<tr>${r.map(c => `<td style="padding:5px 10px;border:1px solid #cbd5e1;">${esc(c)}</td>`).join('')}</tr>`).join('');
        const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><h3>${esc(title)}</h3><table border="1" cellspacing="0">${'<thead><tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody>'}</table></body></html>`;
        const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        downloadBlob(blob, filename);
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function makeOfflineQRSVG(text) {
        let seed = 0;
        for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) >>> 0;
        const n = 21, cell = 7, padPx = 10, size = n * cell + padPx * 2;
        let rects = '';
        const isFinder = (r, c) =>
            (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
        const drawFinder = (sr, sc) => {
            rects += `<rect x="${padPx + sc * cell}" y="${padPx + sr * cell}" width="${7 * cell}" height="${7 * cell}" fill="#0f172a"/>`;
            rects += `<rect x="${padPx + (sc + 1) * cell}" y="${padPx + (sr + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/>`;
            rects += `<rect x="${padPx + (sc + 2) * cell}" y="${padPx + (sr + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#0f172a"/>`;
        };
        drawFinder(0, 0); drawFinder(0, n - 7); drawFinder(n - 7, 0);
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (isFinder(r, c)) continue;
                seed = (seed * 1664525 + 1013904223) >>> 0;
                if ((seed >>> 28) % 2 === 0) {
                    rects += `<rect x="${padPx + c * cell}" y="${padPx + r * cell}" width="${cell}" height="${cell}" fill="#0f172a"/>`;
                }
            }
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="border-radius:10px;border:1px solid #cbd5e1;background:#fff;"><rect width="${size}" height="${size}" fill="#fff"/>${rects}</svg>`;
    }

    function openChangePasswordModal() {
        let modal = document.getElementById('iparkPwdModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'iparkPwdModal';
            modal.className = 'modal-backdrop';
            modal.innerHTML = `<div class="modal-box">
                <div class="modal-head"><h3><i class="fa-solid fa-key" style="color:var(--utt-orange);"></i> Đổi mật khẩu</h3><button class="modal-close" type="button" id="iparkPwdClose">&times;</button></div>
                <form id="iparkPwdForm">
                    <div class="form-group"><label>Mật khẩu hiện tại</label><input type="password" id="ipOldPwd" class="form-control" required></div>
                    <div class="form-group"><label>Mật khẩu mới (tối thiểu 6 ký tự)</label><input type="password" id="ipNewPwd" class="form-control" minlength="6" required></div>
                    <div class="form-group"><label>Xác nhận mật khẩu mới</label><input type="password" id="ipCfPwd" class="form-control" minlength="6" required></div>
                    <div id="ipPwdMsg"></div>
                    <div class="modal-foot">
                        <button type="button" class="btn btn-outline" id="iparkPwdCancel">Hủy</button>
                        <button type="submit" class="btn btn-navy">Cập nhật mật khẩu</button>
                    </div>
                </form>
            </div>`;
            document.body.appendChild(modal);
            modal.querySelector('#iparkPwdClose').onclick = () => modal.classList.remove('open');
            modal.querySelector('#iparkPwdCancel').onclick = () => modal.classList.remove('open');
            modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
            modal.querySelector('#iparkPwdForm').addEventListener('submit', e => {
                e.preventDefault();
                const u = getSession(); if (!u) return;
                const oldP = document.getElementById('ipOldPwd').value;
                const newP = document.getElementById('ipNewPwd').value;
                const cfP = document.getElementById('ipCfPwd').value;
                const db = loadDB();
                const acc = db.accounts.find(a => a.id === u.userId);
                if (!acc || acc.passwordHash !== simpleHash(oldP)) {
                    document.getElementById('ipPwdMsg').innerHTML = '<div class="alert-box err">Mật khẩu hiện tại không chính xác.</div>';
                    return;
                }
                if (newP !== cfP) {
                    document.getElementById('ipPwdMsg').innerHTML = '<div class="alert-box err">Xác nhận mật khẩu mới không khớp.</div>';
                    return;
                }
                acc.passwordHash = simpleHash(newP);
                saveDB(db);
                logAudit('Đổi mật khẩu cá nhân', acc.code, 'Đã thay đổi mật khẩu thành công');
                modal.classList.remove('open');
                toast('Đã đổi mật khẩu thành công.', 'ok');
            });
        }
        modal.querySelector('#iparkPwdForm').reset();
        document.getElementById('ipPwdMsg').innerHTML = '';
        modal.classList.add('open');
    }

    function openProfileInfoModal() {
        const u = getSession(); if (!u) return;
        let modal = document.getElementById('iparkProfileModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'iparkProfileModal';
            modal.className = 'modal-backdrop';
            modal.innerHTML = `<div class="modal-box">
                <div class="modal-head"><h3><i class="fa-solid fa-id-badge" style="color:var(--utt-orange);"></i> Thông tin cá nhân</h3><button class="modal-close" type="button" id="ipProfClose">&times;</button></div>
                <div id="ipProfBody"></div>
                <div class="modal-foot"><button type="button" class="btn btn-navy" id="ipProfOk">Đóng</button></div>
            </div>`;
            document.body.appendChild(modal);
            modal.querySelector('#ipProfClose').onclick = () => modal.classList.remove('open');
            modal.querySelector('#ipProfOk').onclick = () => modal.classList.remove('open');
            modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
        }
        document.getElementById('ipProfBody').innerHTML = `
            <div class="receipt-row"><span>Họ và tên</span><strong>${esc(u.name)}</strong></div>
            <div class="receipt-row"><span>Mã SV / Cán bộ</span><strong>${esc(u.code)}</strong></div>
            <div class="receipt-row"><span>Email đăng nhập</span><strong>${esc(u.email)}</strong></div>
            <div class="receipt-row"><span>Đơn vị / Lớp</span><strong>${esc(u.dept)}</strong></div>
            <div class="receipt-row"><span>Vai trò hệ thống</span><span class="badge badge-info">${esc(roleLabel(u.role))}</span></div>
        `;
        modal.classList.add('open');
    }

    function initAppShell(options) {
        const opts = Object.assign({ activeKey: '', allowedRoles: ['ADMIN', 'STAFF', 'USER'], allowGuest: false }, options || {});
        applyThemeFromStorage();
        const db = loadDB();
        const user = getSession();

        if (!user && !opts.allowGuest) {
            const target = encodeURIComponent(location.pathname.split('/').pop() || 'dashboard.html');
            location.replace(`login.html?next=${target}`);
            return null;
        }

        if (user && !opts.allowedRoles.includes(user.role)) {
            renderShellChrome(db, user, opts.activeKey);
            const main = document.querySelector('main.content-area');
            if (main) {
                main.innerHTML = `<div class="access-denied">
                    <i class="fa-solid fa-shield-halved"></i>
                    <h2>Không có quyền truy cập</h2>
                    <p>Tài khoản <strong>${esc(user.name)}</strong> (${esc(roleLabel(user.role))}) không được phép mở chức năng này theo quy định phân quyền (CN-03).</p>
                    <a href="${user.role === 'USER' ? 'portal.html' : 'dashboard.html'}" class="btn btn-navy"><i class="fa-solid fa-arrow-left"></i> Quay lại trang được phép</a>
                </div>`;
            }
            return { user: null, denied: true };
        }

        renderShellChrome(db, user, opts.activeKey);
        return { user, db, denied: false };
    }

    function renderShellChrome(db, user, activeKey) {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            const groups = [];
            const role = user ? user.role : 'GUEST';
            const visibleModules = MODULES.filter(m => user ? m.roles.includes(role) : (m.key === 'support' || m.key === 'map'));
            visibleModules.forEach(m => {
                if (!groups.includes(m.group)) groups.push(m.group);
            });
            const pendingCount = (user && (user.role === 'ADMIN' || user.role === 'STAFF'))
                ? db.incidents.filter(i => i.status !== 'Đã xử lý').length : 0;

            let menuHtml = `<a href="index.html" class="nav-item"><i class="fa-solid fa-globe"></i><span>Trang giới thiệu</span></a>`;
            groups.forEach(g => {
                menuHtml += `<div class="menu-label">${esc(g)}</div>`;
                visibleModules.filter(m => m.group === g).forEach(m => {
                    const badge = (m.key === 'incidents' && pendingCount > 0) ? `<span class="nav-badge">${pendingCount}</span>` : '';
                    menuHtml += `<a href="${m.href}" class="nav-item ${m.key === activeKey ? 'active' : ''}"><i class="fa-solid ${m.icon}"></i><span>${esc(m.title)}</span>${badge}</a>`;
                });
            });

            sidebar.innerHTML = `
                <a href="dashboard.html" class="sidebar-brand">
                    <img src="https://utt.edu.vn/uploads/file-manager/images/Logo%20UTT_logo-40x60-xanh.png" alt="Logo UTT" class="brand-logo" onerror="this.style.display='none'">
                    <div class="brand-text">
                        <span class="brand-title">UTT iPARK</span>
                        <span class="brand-subtitle">Công nghệ GTVT</span>
                    </div>
                </a>
                <nav class="sidebar-menu">${menuHtml}</nav>
                <div class="sidebar-footer">
                    <div class="user-avatar-sm">${esc(user ? user.initials : 'KH')}</div>
                    <div class="user-info">
                        <div class="name">${esc(user ? user.name : 'Khách truy cập')}</div>
                        <div class="role">${esc(user ? user.dept : 'Chưa đăng nhập')}</div>
                    </div>
                </div>
            `;

            if (!document.getElementById('iparkSidebarOverlay')) {
                const ov = document.createElement('div');
                ov.id = 'iparkSidebarOverlay';
                ov.className = 'sidebar-overlay';
                ov.onclick = () => { sidebar.classList.remove('open'); ov.classList.remove('show'); };
                document.body.appendChild(ov);
            }
        }

        const header = document.querySelector('header.top-header');
        if (header) {
            const notifs = getNotifications(db, user);
            const curTheme = document.documentElement.getAttribute('data-theme') === 'dark';
            header.innerHTML = `
                <div class="header-left">
                    <button class="btn-menu-mobile" id="menuToggle" aria-label="Mở menu"><i class="fa-solid fa-bars"></i></button>
                    <div class="search-box">
                        <i class="fa-solid fa-magnifying-glass"></i>
                        <input type="text" id="globalSearchInput" autocomplete="off" placeholder="Tìm chức năng, biển số, mã RFID, chủ xe...">
                        <div class="search-dropdown" id="globalSearchDropdown"></div>
                    </div>
                </div>
                <div class="header-right">
                    <button class="icon-btn" id="themeToggle" title="Chuyển đổi giao diện Sáng / Tối">
                        <i class="fa-regular ${curTheme ? 'fa-sun' : 'fa-moon'}"></i>
                    </button>
                    <button class="icon-btn" id="notifToggle" title="Thông báo & cảnh báo">
                        <i class="fa-regular fa-bell"></i>
                        ${notifs.length > 0 ? `<span class="notif-dot">${notifs.length}</span>` : ''}
                    </button>
                    <div class="dropdown-panel" id="notifPanel">
                        <div class="dropdown-head"><span>Thông báo (${notifs.length})</span><small style="color:var(--text-secondary);">Tự động cập nhật</small></div>
                        <div class="dropdown-list">
                            ${notifs.length ? notifs.map(n => `
                                <a href="${n.href}" class="notif-item ${n.level}">
                                    <div class="n-icon"><i class="fa-solid ${n.icon}"></i></div>
                                    <div><strong>${esc(n.title)}</strong><small>${esc(n.sub)}</small></div>
                                </a>`).join('') : '<div style="padding:18px;text-align:center;color:var(--text-secondary);font-size:13px;">Không có cảnh báo mới.</div>'}
                        </div>
                    </div>
                    ${user ? `
                        <div class="profile-chip" id="profileToggle">
                            <div class="profile-avatar">${esc(user.initials)}</div>
                            <div class="profile-meta">
                                <span class="profile-name">${esc(user.name)}</span>
                                <span class="profile-role">${esc(roleLabel(user.role))}</span>
                            </div>
                        </div>
                        <div class="dropdown-panel" id="profilePanel" style="width:230px;">
                            <div class="dropdown-head"><div><div>${esc(user.name)}</div><small style="font-weight:400;color:var(--text-secondary);">${esc(user.code)}</small></div></div>
                            <button type="button" class="profile-menu-item" id="btnShowProfile"><i class="fa-regular fa-id-card"></i>Thông tin cá nhân</button>
                            <button type="button" class="profile-menu-item" id="btnOpenPwd"><i class="fa-solid fa-key"></i>Đổi mật khẩu</button>
                            <a href="portal.html" class="profile-menu-item"><i class="fa-solid fa-mobile-screen-button"></i>Cổng cá nhân</a>
                            <button type="button" class="profile-menu-item danger" id="btnLogout"><i class="fa-solid fa-right-from-bracket"></i>Đăng xuất</button>
                        </div>
                    ` : `<a href="login.html" class="btn btn-navy btn-sm"><i class="fa-solid fa-right-to-bracket"></i>Đăng nhập</a>`}
                </div>
            `;

            const menuBtn = document.getElementById('menuToggle');
            const ov = document.getElementById('iparkSidebarOverlay');
            if (menuBtn && sidebar) {
                menuBtn.onclick = () => {
                    sidebar.classList.toggle('open');
                    if (ov) ov.classList.toggle('show', sidebar.classList.contains('open'));
                };
            }

            const themeBtn = document.getElementById('themeToggle');
            themeBtn.onclick = () => {
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                const next = isDark ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', next);
                localStorage.setItem(THEME_KEY, next);
                themeBtn.innerHTML = `<i class="fa-regular ${next === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>`;
            };

            const notifBtn = document.getElementById('notifToggle');
            const notifPanel = document.getElementById('notifPanel');
            const profBtn = document.getElementById('profileToggle');
            const profPanel = document.getElementById('profilePanel');

            notifBtn.onclick = e => {
                e.stopPropagation();
                notifPanel.classList.toggle('open');
                if (profPanel) profPanel.classList.remove('open');
            };
            if (profBtn && profPanel) {
                profBtn.onclick = e => {
                    e.stopPropagation();
                    profPanel.classList.toggle('open');
                    notifPanel.classList.remove('open');
                };
                document.getElementById('btnShowProfile').onclick = () => { profPanel.classList.remove('open'); openProfileInfoModal(); };
                document.getElementById('btnOpenPwd').onclick = () => { profPanel.classList.remove('open'); openChangePasswordModal(); };
                document.getElementById('btnLogout').onclick = () => { clearSession(); location.href = 'login.html'; };
            }
            document.addEventListener('click', () => {
                notifPanel.classList.remove('open');
                if (profPanel) profPanel.classList.remove('open');
                const sd = document.getElementById('globalSearchDropdown');
                if (sd) sd.classList.remove('open');
            });

            // CN-02: Global Search
            const searchInput = document.getElementById('globalSearchInput');
            const searchDrop = document.getElementById('globalSearchDropdown');
            searchInput.addEventListener('click', e => e.stopPropagation());
            searchInput.addEventListener('input', () => {
                const kw = searchInput.value.trim().toLowerCase();
                if (!kw) { searchDrop.classList.remove('open'); return; }
                const curDb = loadDB();
                const modMatches = MODULES.filter(m => (!user || m.roles.includes(user.role)) && (`${m.title} ${m.desc}`.toLowerCase().includes(kw)));
                let vehMatches = [], ownerMatches = [];
                if (user && (user.role === 'ADMIN' || user.role === 'STAFF')) {
                    vehMatches = curDb.vehicles.filter(v => `${v.plate} ${v.rfid} ${v.brand}`.toLowerCase().includes(kw)).slice(0, 4);
                    ownerMatches = curDb.owners.filter(o => `${o.name} ${o.code} ${o.phone}`.toLowerCase().includes(kw)).slice(0, 4);
                } else if (user) {
                    const mo = curDb.owners.find(o => o.userId === user.userId);
                    if (mo) vehMatches = curDb.vehicles.filter(v => v.ownerId === mo.id && `${v.plate} ${v.rfid}`.toLowerCase().includes(kw));
                }
                let html = '';
                if (modMatches.length) {
                    html += '<div class="search-group-label">Chức năng</div>' + modMatches.slice(0, 5).map(m =>
                        `<a href="${m.href}" class="search-item"><i class="fa-solid ${m.icon}"></i><div><strong>${esc(m.title)}</strong><small>${esc(m.desc)}</small></div></a>`
                    ).join('');
                }
                if (vehMatches.length) {
                    html += '<div class="search-group-label">Phương tiện / RFID</div>' + vehMatches.map(v =>
                        `<a href="${user.role === 'USER' ? 'portal.html' : 'vehicles.html?q=' + encodeURIComponent(v.plate)}" class="search-item"><i class="fa-solid fa-car-side"></i><div><strong>${esc(v.plate)}</strong><small>RFID: ${esc(v.rfid || '—')} · ${esc(v.brand)}</small></div></a>`
                    ).join('');
                }
                if (ownerMatches.length) {
                    html += '<div class="search-group-label">Chủ xe</div>' + ownerMatches.map(o =>
                        `<a href="vehicles.html?q=${encodeURIComponent(o.code)}" class="search-item"><i class="fa-solid fa-user"></i><div><strong>${esc(o.name)}</strong><small>${esc(o.code)} · ${esc(o.group)}</small></div></a>`
                    ).join('');
                }
                if (!html) html = '<div style="padding:14px;text-align:center;color:var(--text-secondary);font-size:12.5px;">Không tìm thấy kết quả phù hợp.</div>';
                searchDrop.innerHTML = html;
                searchDrop.classList.add('open');
            });
        }
    }

    window.UTT = {
        loadDB, saveDB, resetDB, getSession, setSession, clearSession,
        attemptLogin, getLockoutState, logAudit, MODULES, roleLabel,
        getNotifications, initAppShell, renderShellChrome, toast, esc,
        money, normPlate, nowDate, nowTime, nowDateTime, addDays,
        daysFromToday, formatDateVN, makePlateImage, makeOfflineQRSVG,
        exportCSV, exportExcelHTML, simpleHash, applyThemeFromStorage,
        MAX_LOGIN_FAILS, LOCKOUT_SECONDS
    };
})();
