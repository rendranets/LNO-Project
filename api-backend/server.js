const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Helper to normalize phone numbers (0813... -> 62813...)
function normalizePicPhone(phone) {
    if (!phone) return '';
    let cleaned = phone.trim().replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) {
        cleaned = '62' + cleaned.substring(1);
    }
    return cleaned;
}

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'UP', service: 'dashboard-api', ORM: 'Prisma' });
});

// GET /api/handovers - List handovers by date, date range (startDate & endDate), or multiple dates
app.get('/api/handovers', async (req, res) => {
    try {
        const { date, startDate, endDate, dates } = req.query;
        let whereCondition = {};

        if (startDate && endDate) {
            whereCondition = {
                handover_date: {
                    gte: new Date(startDate),
                    lte: new Date(endDate)
                }
            };
        } else if (dates) {
            const dateList = dates.split(',').map(d => new Date(d.trim())).filter(d => !isNaN(d.getTime()));
            whereCondition = {
                handover_date: {
                    in: dateList
                }
            };
        } else {
            const dateStr = date || new Date().toISOString().split('T')[0];
            whereCondition = {
                handover_date: new Date(dateStr)
            };
        }

        const handovers = await prisma.handover.findMany({
            where: whereCondition,
            orderBy: [
                { handover_date: 'asc' },
                { id: 'asc' }
            ]
        });

        res.json({ success: true, data: handovers });
    } catch (err) {
        console.error('Prisma GET Error:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// GET /api/handovers/:id - Get single handover
app.get('/api/handovers/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const handover = await prisma.handover.findUnique({ where: { id } });
        if (!handover) {
            return res.status(404).json({ success: false, error: 'Handover not found' });
        }
        res.json({ success: true, data: handover });
    } catch (err) {
        console.error('Prisma GET ID Error:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// POST /api/handovers - Create handover entry
app.post('/api/handovers', async (req, res) => {
    try {
        const body = req.body;
        const handover_date = new Date(body.handover_date);
        const pic_phone = normalizePicPhone(body.pic_phone);

        const created = await prisma.handover.create({
            data: {
                handover_date,
                category: body.category,
                name: body.name,
                sop_mop_link: body.sop_mop_link || null,
                activity_link: body.activity_link || null,
                environment: body.environment || null,
                pic_phone,
                description: body.description,
                teams_link: body.teams_link || null,
                shift: body.shift,
                status: body.status || 'pending'
            }
        });

        res.json({ success: true, message: 'Handover created', data: created });
    } catch (err) {
        console.error('Prisma POST Error:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// PUT /api/handovers/:id - Update handover entry
app.put('/api/handovers/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const body = req.body;

        const updateData = {};
        if (body.handover_date) updateData.handover_date = new Date(body.handover_date);
        if (body.category) updateData.category = body.category;
        if (body.name) updateData.name = body.name;
        if (body.sop_mop_link !== undefined) updateData.sop_mop_link = body.sop_mop_link;
        if (body.activity_link !== undefined) updateData.activity_link = body.activity_link;
        if (body.environment !== undefined) updateData.environment = body.environment;
        if (body.pic_phone) updateData.pic_phone = normalizePicPhone(body.pic_phone);
        if (body.description) updateData.description = body.description;
        if (body.teams_link !== undefined) updateData.teams_link = body.teams_link;
        if (body.shift) updateData.shift = body.shift;
        if (body.status) updateData.status = body.status;

        const updated = await prisma.handover.update({
            where: { id },
            data: updateData
        });

        res.json({ success: true, message: 'Handover updated', data: updated });
    } catch (err) {
        console.error('Prisma PUT Error:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// DELETE /api/handovers/:id - Delete handover entry
app.delete('/api/handovers/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        await prisma.handover.delete({ where: { id } });
        res.json({ success: true, message: 'Handover deleted' });
    } catch (err) {
        console.error('Prisma DELETE Error:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

app.listen(port, '0.0.0.0', () => {
    console.log(`🚀 API Backend running on http://0.0.0.0:${port} with Prisma ORM`);
});
