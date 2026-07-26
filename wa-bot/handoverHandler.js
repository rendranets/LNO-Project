const db = require('./db');

// Helper to format date YYYY-MM-DD
function formatDate(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getTodayStr() {
    return formatDate(new Date());
}

function getTomorrowStr() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatDate(d);
}

// Normalize phone numbers like 081388852539 -> 6281388852539
function normalizePicPhone(phone) {
    if (!phone) return '';
    let cleaned = phone.trim().replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) {
        cleaned = '62' + cleaned.substring(1);
    }
    return cleaned;
}

// In-memory conversation state machine per sender/chat
const userStates = new Map();

// Declarative Command Configuration Map
const COMMAND_CONFIGS = {
    '/handover': { action: 'VIEW_HANDOVER', title: 'Choose Handover Date' },
    'handover': { action: 'VIEW_HANDOVER', title: 'Choose Handover Date' },
    '/input handover': { action: 'INPUT_HANDOVER', title: 'Input Handover - Step 1: Choose Handover Date' },
    'input handover': { action: 'INPUT_HANDOVER', title: 'Input Handover - Step 1: Choose Handover Date' },
    '/review handover': { action: 'REVIEW_HANDOVER', title: 'Review Handover Status - Step 1: Choose Date' },
    'review handover': { action: 'REVIEW_HANDOVER', title: 'Review Handover Status - Step 1: Choose Date' },
    '/edit handover': { action: 'EDIT_HANDOVER', title: 'Edit Handover - Step 1: Choose Date' },
    'edit handover': { action: 'EDIT_HANDOVER', title: 'Edit Handover - Step 1: Choose Date' },
    '/edit': { action: 'EDIT_HANDOVER', title: 'Edit Handover - Step 1: Choose Date' },
    'edit': { action: 'EDIT_HANDOVER', title: 'Edit Handover - Step 1: Choose Date' },
    '/remove handover': { action: 'REMOVE_HANDOVER', title: 'Remove Handover - Step 1: Choose Date' },
    'remove handover': { action: 'REMOVE_HANDOVER', title: 'Remove Handover - Step 1: Choose Date' },
};

// Status Emojis Lookup Map
const STATUS_EMOJIS = {
    done: '🟢',
    onprogress: '🔵',
    pending: '🟡',
    cancel: '🔴'
};

function getStatusEmoji(status) {
    return STATUS_EMOJIS[status] || '⚪';
}

/**
 * Main Message Handler for Handover Feature
 */
async function handleHandoverMessage(msg) {
    const sender = msg.from;
    const text = (msg.body || '').trim();

    // Check if user is currently in a step-by-step interactive flow
    if (userStates.has(sender)) {
        const state = userStates.get(sender);
        return await processInteractiveStep(msg, state, text);
    }

    // Command Router
    const cmdConfig = COMMAND_CONFIGS[text.toLowerCase()];
    if (cmdConfig) {
        userStates.set(sender, { action: cmdConfig.action, step: 'CHOOSE_DATE', data: {} });
        return await msg.reply(
            `*${cmdConfig.title}:*\n` +
            `1. Today (${getTodayStr()})\n` +
            `2. Tomorrow (${getTomorrowStr()})\n\n` +
            `_Reply with 1 or 2 (or type "cancel" to exit)_`
        );
    }

    return false; // Message was not a handover command
}

// Extract Date from User Input Choice
function resolveDateChoice(input) {
    const text = input.trim().toLowerCase();
    if (text === '1' || text.includes('today')) return getTodayStr();
    if (text === '2' || text.includes('tomorrow')) return getTomorrowStr();
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
    return null;
}

/**
 * Handle Step-by-Step Interactive Input and Command Conversations
 */
async function processInteractiveStep(msg, state, text) {
    const sender = msg.from;

    if (text.toLowerCase() === 'cancel') {
        userStates.delete(sender);
        return await msg.reply('❌ Handover action cancelled.');
    }

    // -------------------------------------------------------------
    // VIEW HANDOVER
    // -------------------------------------------------------------
    if (state.action === 'VIEW_HANDOVER') {
        const dateStr = resolveDateChoice(text);
        if (!dateStr) {
            return await msg.reply('Invalid choice. Reply 1 for Today or 2 for Tomorrow.');
        }
        userStates.delete(sender);
        return await renderHandoverList(msg, dateStr);
    }

    // -------------------------------------------------------------
    // REVIEW HANDOVER STATUS
    // -------------------------------------------------------------
    if (state.action === 'REVIEW_HANDOVER') {
        if (state.step === 'CHOOSE_DATE') {
            const dateStr = resolveDateChoice(text);
            if (!dateStr) return await msg.reply('Invalid choice. Reply 1 for Today or 2 for Tomorrow.');

            const [rows] = await db.query('SELECT * FROM handovers WHERE handover_date = ? ORDER BY id ASC', [dateStr]);
            if (rows.length === 0) {
                userStates.delete(sender);
                return await msg.reply(`No handovers found for ${dateStr}.`);
            }

            state.dateStr = dateStr;
            state.items = rows;
            state.step = 'SELECT_ITEM_AND_STATUS';

            let responseText = `*Review Handover - Select Item & Status for ${dateStr}:*\n\n`;
            rows.forEach((item, index) => {
                const statusEmoji = getStatusEmoji(item.status);
                responseText += `${index + 1}) [${statusEmoji} ${item.status.toUpperCase()}] ${item.name}\n`;
            });

            responseText += `\n*Reply in format:* \`<item_number> <status>\`\n` +
                `Status options: \`done\`, \`onprogress\`, \`pending\`, \`cancel\`\n` +
                `*Example:* \`1 done\` or \`2 onprogress\``;

            return await msg.reply(responseText);
        }

        if (state.step === 'SELECT_ITEM_AND_STATUS') {
            const parts = text.trim().split(/\s+/);
            const num = parseInt(parts[0]);
            const newStatus = (parts[1] || '').toLowerCase();

            const validStatuses = ['done', 'onprogress', 'pending', 'cancel'];

            if (isNaN(num) || num < 1 || num > state.items.length || !validStatuses.includes(newStatus)) {
                return await msg.reply(`Invalid format. Reply like \`1 done\` or \`2 onprogress\`. Valid statuses: done, onprogress, pending, cancel.`);
            }

            const targetItem = state.items[num - 1];
            await db.query('UPDATE handovers SET status = ? WHERE id = ?', [targetItem.id]);
            userStates.delete(sender);

            await msg.reply(`✅ Updated Item #${num} ("${targetItem.name}") status to *${newStatus.toUpperCase()}*!`);
            return await renderHandoverList(msg, state.dateStr);
        }
    }

    // -------------------------------------------------------------
    // REMOVE HANDOVER
    // -------------------------------------------------------------
    if (state.action === 'REMOVE_HANDOVER') {
        if (state.step === 'CHOOSE_DATE') {
            const dateStr = resolveDateChoice(text);
            if (!dateStr) return await msg.reply('Invalid choice. Reply 1 for Today or 2 for Tomorrow.');

            const [rows] = await db.query('SELECT * FROM handovers WHERE handover_date = ? ORDER BY id ASC', [dateStr]);
            if (rows.length === 0) {
                userStates.delete(sender);
                return await msg.reply(`No handovers found for ${dateStr}.`);
            }

            state.dateStr = dateStr;
            state.items = rows;
            state.step = 'SELECT_ITEM';

            let responseText = `*Remove Handover - Choose Item Number to Remove (${dateStr}):*\n\n`;
            rows.forEach((item, index) => {
                responseText += `${index + 1}) ${item.name}\n`;
            });
            responseText += `\n_Reply with item number (e.g. 1)_`;
            return await msg.reply(responseText);
        }

        if (state.step === 'SELECT_ITEM') {
            const num = parseInt(text);
            if (isNaN(num) || num < 1 || num > state.items.length) {
                return await msg.reply(`Invalid number. Reply with a number between 1 and ${state.items.length}.`);
            }

            const targetItem = state.items[num - 1];
            await db.query('DELETE FROM handovers WHERE id = ?', [targetItem.id]);
            userStates.delete(sender);

            await msg.reply(`🗑️ Handover Item #${num} ("${targetItem.name}") has been removed.`);
            return await renderHandoverList(msg, state.dateStr);
        }
    }

    // -------------------------------------------------------------
    // EDIT HANDOVER (ALL 10 FIELDS INCLUDED)
    // -------------------------------------------------------------
    if (state.action === 'EDIT_HANDOVER') {
        if (state.step === 'CHOOSE_DATE') {
            const dateStr = resolveDateChoice(text);
            if (!dateStr) return await msg.reply('Invalid choice. Reply 1 for Today or 2 for Tomorrow.');

            const [rows] = await db.query('SELECT * FROM handovers WHERE handover_date = ? ORDER BY id ASC', [dateStr]);
            if (rows.length === 0) {
                userStates.delete(sender);
                return await msg.reply(`No handovers found for ${dateStr}.`);
            }

            state.dateStr = dateStr;
            state.items = rows;
            state.step = 'SELECT_ITEM';

            let responseText = `*Edit Handover - Choose Item Number (${dateStr}):*\n\n`;
            rows.forEach((item, index) => {
                responseText += `${index + 1}) ${item.name} (${item.category})\n`;
            });
            responseText += `\n_Reply with item number (e.g. 1)_`;
            return await msg.reply(responseText);
        }

        if (state.step === 'SELECT_ITEM') {
            const num = parseInt(text);
            if (isNaN(num) || num < 1 || num > state.items.length) {
                return await msg.reply(`Invalid number. Reply with a number between 1 and ${state.items.length}.`);
            }

            state.targetItem = state.items[num - 1];
            state.step = 'CHOOSE_FIELD';

            return await msg.reply(
                `Editing Item #${num}: *${state.targetItem.name}*\n\n` +
                `*Select Field to Edit:*\n` +
                `1. Title / Name\n` +
                `2. Category\n` +
                `3. SOP / MOP Link\n` +
                `4. Activity Link\n` +
                `5. Environment (Production / Piloting)\n` +
                `6. PIC Phone Number\n` +
                `7. Description\n` +
                `8. Teams Link\n` +
                `9. Shift (Shift 1, Shift 2, Shift 3)\n` +
                `10. Status (done 🟢, onprogress 🔵, pending 🟡, cancel 🔴)\n\n` +
                `_Reply with field number (1 - 10)_`
            );
        }

        if (state.step === 'CHOOSE_FIELD') {
            const fieldChoice = text.trim();

            if (fieldChoice === '1' || fieldChoice.toLowerCase().includes('title') || fieldChoice.toLowerCase().includes('name')) {
                state.step = 'INPUT_NAME';
                return await msg.reply(`*Current Title:* "${state.targetItem.name}"\n\nPlease enter the new Name / Title:`);
            }
            if (fieldChoice === '2' || fieldChoice.toLowerCase().includes('cat')) {
                state.step = 'CHOOSE_CATEGORY';
                return await msg.reply(
                    `*Current Category:* "${state.targetItem.category}"\n\n` +
                    `Choose new Category:\n` +
                    `1. Deployment\n` +
                    `2. NCM OPS\n` +
                    `3. Service Request\n` +
                    `4. Other\n\n` +
                    `_Reply 1, 2, 3, or 4_`
                );
            }
            if (fieldChoice === '3' || fieldChoice.toLowerCase().includes('sop') || fieldChoice.toLowerCase().includes('mop')) {
                state.step = 'INPUT_SOP_MOP';
                return await msg.reply(`*Current SOP/MOP Link:* ${state.targetItem.sop_mop_link || 'None'}\n\nPlease enter the new SOP/MOP Link (or send "-" to clear):`);
            }
            if (fieldChoice === '4' || fieldChoice.toLowerCase().includes('act')) {
                state.step = 'INPUT_ACTIVITY';
                return await msg.reply(`*Current Activity Link:* ${state.targetItem.activity_link || 'None'}\n\nPlease enter the new Activity Link (or send "-" to clear):`);
            }
            if (fieldChoice === '5' || fieldChoice.toLowerCase().includes('env')) {
                state.step = 'CHOOSE_ENV';
                return await msg.reply(
                    `*Current Environment:* "${state.targetItem.environment || 'None'}"\n\n` +
                    `Choose new Environment:\n` +
                    `1. Production\n` +
                    `2. Piloting\n\n` +
                    `_Reply 1 or 2_`
                );
            }
            if (fieldChoice === '6' || fieldChoice.toLowerCase().includes('pic') || fieldChoice.toLowerCase().includes('phone')) {
                state.step = 'INPUT_PIC';
                return await msg.reply(`*Current PIC Phone:* ${state.targetItem.pic_phone}\n\nPlease enter the new PIC Phone Number:`);
            }
            if (fieldChoice === '7' || fieldChoice.toLowerCase().includes('desc')) {
                state.step = 'INPUT_DESCRIPTION';
                return await msg.reply(`*Current Description:* "${state.targetItem.description}"\n\nPlease enter the new Description:`);
            }
            if (fieldChoice === '8' || fieldChoice.toLowerCase().includes('team')) {
                state.step = 'INPUT_TEAMS';
                return await msg.reply(`*Current Teams Link:* ${state.targetItem.teams_link || 'None'}\n\nPlease enter the new Teams Link (or send "-" to clear):`);
            }
            if (fieldChoice === '9' || fieldChoice.toLowerCase().includes('shift') || fieldChoice.toLowerCase().includes('waktu')) {
                state.step = 'CHOOSE_SHIFT';
                return await msg.reply(
                    `*Current Shift:* "${state.targetItem.shift}"\n\n` +
                    `Choose new Shift:\n` +
                    `1. Shift 1\n` +
                    `2. Shift 2\n` +
                    `3. Shift 3\n\n` +
                    `_Reply 1, 2, or 3_`
                );
            }
            if (fieldChoice === '10' || fieldChoice.toLowerCase().includes('stat')) {
                state.step = 'CHOOSE_STATUS';
                return await msg.reply(
                    `*Current Status:* ${getStatusEmoji(state.targetItem.status)} ${state.targetItem.status}\n\n` +
                    `Choose new Status:\n` +
                    `1. done 🟢\n` +
                    `2. onprogress 🔵\n` +
                    `3. pending 🟡\n` +
                    `4. cancel 🔴\n\n` +
                    `_Reply 1, 2, 3, or 4_`
                );
            }

            return await msg.reply('Invalid choice. Reply with a field number from 1 to 10.');
        }

        // Processing update for the chosen field
        let updateColumn = null;
        let updateValue = null;
        let fieldNameLabel = '';

        if (state.step === 'INPUT_NAME') {
            updateColumn = 'name';
            updateValue = text;
            fieldNameLabel = 'Title / Name';
        } else if (state.step === 'CHOOSE_CATEGORY') {
            const catMap = { '1': 'Deployment', '2': 'NCM OPS', '3': 'Service Request', '4': 'Other' };
            updateColumn = 'category';
            updateValue = catMap[text] || text;
            fieldNameLabel = 'Category';
        } else if (state.step === 'INPUT_SOP_MOP') {
            updateColumn = 'sop_mop_link';
            updateValue = (text === '-' || text.toLowerCase() === 'none') ? null : text;
            fieldNameLabel = 'SOP / MOP Link';
        } else if (state.step === 'INPUT_ACTIVITY') {
            updateColumn = 'activity_link';
            updateValue = (text === '-' || text.toLowerCase() === 'none') ? null : text;
            fieldNameLabel = 'Activity Link';
        } else if (state.step === 'CHOOSE_ENV') {
            updateColumn = 'environment';
            if (text === '1' || text.toLowerCase().includes('prod')) updateValue = 'Production';
            else if (text === '2' || text.toLowerCase().includes('pilot')) updateValue = 'Piloting';
            else return await msg.reply('Invalid choice. Reply 1 for Production or 2 for Piloting.');
            fieldNameLabel = 'Environment';
        } else if (state.step === 'INPUT_PIC') {
            updateColumn = 'pic_phone';
            updateValue = normalizePicPhone(text);
            fieldNameLabel = 'PIC Phone Number';
        } else if (state.step === 'INPUT_DESCRIPTION') {
            updateColumn = 'description';
            updateValue = text;
            fieldNameLabel = 'Description';
        } else if (state.step === 'INPUT_TEAMS') {
            updateColumn = 'teams_link';
            updateValue = (text === '-' || text.toLowerCase() === 'none') ? null : text;
            fieldNameLabel = 'Teams Link';
        } else if (state.step === 'CHOOSE_SHIFT') {
            const shiftMap = { '1': 'Shift 1', '2': 'Shift 2', '3': 'Shift 3' };
            updateColumn = 'shift';
            updateValue = shiftMap[text] || text;
            if (!['Shift 1', 'Shift 2', 'Shift 3'].includes(updateValue)) {
                return await msg.reply('Invalid choice. Reply 1 for Shift 1, 2 for Shift 2, or 3 for Shift 3.');
            }
            fieldNameLabel = 'Shift';
        } else if (state.step === 'CHOOSE_STATUS') {
            const statusMap = { '1': 'done', '2': 'onprogress', '3': 'pending', '4': 'cancel' };
            updateColumn = 'status';
            updateValue = statusMap[text] || text.toLowerCase();
            if (!['done', 'onprogress', 'pending', 'cancel'].includes(updateValue)) {
                return await msg.reply('Invalid status. Reply 1 for done, 2 for onprogress, 3 for pending, or 4 for cancel.');
            }
            fieldNameLabel = 'Status';
        }

        if (updateColumn) {
            try {
                await db.query(
                    `UPDATE handovers SET ${updateColumn} = ?, updated_at = NOW() WHERE id = ?`,
                    [updateValue, state.targetItem.id]
                );
                userStates.delete(sender);

                await msg.reply(`✏️ *Updated ${fieldNameLabel} for "${state.targetItem.name}" successfully!* 🎉`);
                return await renderHandoverList(msg, state.dateStr);
            } catch (err) {
                console.error('Error updating handover in DB:', err);
                userStates.delete(sender);
                return await msg.reply(`❌ *Failed to update handover!*\nError: ${err.message || 'Database error occurred.'}`);
            }
        }
    }

    // -------------------------------------------------------------
    // INPUT HANDOVER (INTERACTIVE / STEP-BY-STEP FORM)
    // -------------------------------------------------------------
    if (state.action === 'INPUT_HANDOVER') {
        if (state.step === 'CHOOSE_DATE') {
            const dateStr = resolveDateChoice(text);
            if (!dateStr) return await msg.reply('Invalid choice. Reply 1 for Today or 2 for Tomorrow.');

            state.data.handover_date = dateStr;
            state.step = 'CHOOSE_TYPE';

            return await msg.reply(
                `*Input Handover - Step 2: Choose Type of Handover*\n` +
                `1. Deployment\n` +
                `2. NCM OPS\n` +
                `3. Service Request\n` +
                `4. Other\n\n` +
                `_Reply with 1, 2, 3, or 4_`
            );
        }

        if (state.step === 'CHOOSE_TYPE') {
            const typeMap = {
                '1': 'Deployment',
                '2': 'NCM OPS',
                '3': 'Service Request',
                '4': 'Other'
            };
            const selectedCategory = typeMap[text] || text;
            if (!['Deployment', 'NCM OPS', 'Service Request', 'Other'].includes(selectedCategory)) {
                return await msg.reply('Invalid choice. Reply 1 for Deployment, 2 for NCM OPS, 3 for Service Request, or 4 for Other.');
            }

            state.data.category = selectedCategory;
            state.step = 'INPUT_NAME';

            const exampleName = selectedCategory === 'Deployment'
                ? '20260716 - NCM - ApplicationName - ProjectName'
                : 'NCM OPS LNO - Update Data Pegawai';

            return await msg.reply(
                `*Step 3: Enter Handover Name / Activity*\n` +
                `Example: \`${exampleName}\``
            );
        }

        if (state.step === 'INPUT_NAME') {
            state.data.name = text;

            if (state.data.category === 'Deployment') {
                state.step = 'INPUT_SOP_MOP';
                return await msg.reply(`*Step 4: Enter SOP/MOP Link*\nExample: \`https://confluence.co.id/x/8oYtdQ\``);
            } else {
                state.step = 'INPUT_ACTIVITY_LINK';
                return await msg.reply(`*Step 4: Enter Link Activity*\nExample: \`https://confluence.co.id/x/HXj4d\``);
            }
        }

        if (state.step === 'INPUT_SOP_MOP') {
            state.data.sop_mop_link = text;
            state.step = 'CHOOSE_ENVIRONMENT';
            return await msg.reply(
                `*Step 5: Choose Environment*\n` +
                `1. Production\n` +
                `2. Piloting\n\n` +
                `_Reply 1 or 2_`
            );
        }

        if (state.step === 'CHOOSE_ENVIRONMENT') {
            if (text === '1' || text.toLowerCase().includes('prod')) state.data.environment = 'Production';
            else if (text === '2' || text.toLowerCase().includes('pilot')) state.data.environment = 'Piloting';
            else return await msg.reply('Invalid choice. Reply 1 for Production or 2 for Piloting.');

            state.step = 'INPUT_PIC';
            return await msg.reply(`*Step 6: Enter PIC Phone Number*\nExample: \`081388852539\` or \`6281388852539\``);
        }

        if (state.step === 'INPUT_ACTIVITY_LINK') {
            state.data.activity_link = text;
            state.step = 'INPUT_PIC';
            return await msg.reply(`*Step 5: Enter PIC Phone Number*\nExample: \`081388852539\` or \`6281388852539\``);
        }

        if (state.step === 'INPUT_PIC') {
            state.data.pic_phone = normalizePicPhone(text);
            state.step = 'INPUT_DESCRIPTION';
            return await msg.reply(`*Step 7: Enter Description*\nExample: \`Deployment dijam 19.15 WIB\``);
        }

        if (state.step === 'INPUT_DESCRIPTION') {
            state.data.description = text;

            if (state.data.category === 'Deployment') {
                state.step = 'CHOOSE_TEAMS_LINK';
                return await msg.reply(
                    `*Step 8: Choose Teams Link*\n` +
                    `1. https://bbri.id/Deployment1\n` +
                    `2. https://bbri.id/Deployment2\n` +
                    `3. https://bbri.id/Deployment3\n` +
                    `4. https://bbri.id/Deployment4\n\n` +
                    `_Reply 1, 2, 3, or 4 (or send custom link)_`
                );
            } else {
                state.step = 'CHOOSE_SHIFT';
                return await msg.reply(
                    `*Step 6: Choose Waktu / Shift*\n` +
                    `1. Shift 1\n` +
                    `2. Shift 2\n` +
                    `3. Shift 3\n\n` +
                    `_Reply 1, 2, or 3_`
                );
            }
        }

        if (state.step === 'CHOOSE_TEAMS_LINK') {
            const teamsMap = {
                '1': 'https://bbri.id/Deployment1',
                '2': 'https://bbri.id/Deployment2',
                '3': 'https://bbri.id/Deployment3',
                '4': 'https://bbri.id/Deployment4'
            };
            state.data.teams_link = teamsMap[text] || text;
            state.step = 'CHOOSE_SHIFT';
            return await msg.reply(
                `*Step 9: Choose Waktu / Shift*\n` +
                `1. Shift 1\n` +
                `2. Shift 2\n` +
                `3. Shift 3\n\n` +
                `_Reply 1, 2, or 3_`
            );
        }

        if (state.step === 'CHOOSE_SHIFT') {
            const shiftMap = {
                '1': 'Shift 1',
                '2': 'Shift 2',
                '3': 'Shift 3'
            };
            const selectedShift = shiftMap[text] || text;
            if (!['Shift 1', 'Shift 2', 'Shift 3'].includes(selectedShift)) {
                return await msg.reply('Invalid choice. Reply 1 for Shift 1, 2 for Shift 2, or 3 for Shift 3.');
            }

            state.data.shift = selectedShift;
            state.data.status = 'pending';

            try {
                // Insert into Database
                const insertSQL = `
                    INSERT INTO handovers 
                    (handover_date, category, name, sop_mop_link, activity_link, environment, pic_phone, description, teams_link, shift, status, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
                `;

                await db.query(insertSQL, [
                    state.data.handover_date,
                    state.data.category,
                    state.data.name,
                    state.data.sop_mop_link || null,
                    state.data.activity_link || null,
                    state.data.environment || null,
                    state.data.pic_phone,
                    state.data.description,
                    state.data.teams_link || null,
                    state.data.shift,
                    state.data.status
                ]);

                const dateSaved = state.data.handover_date;
                userStates.delete(sender);

                await msg.reply('✅ *Success! Handover entry created successfully.* 🎉');
                return await renderHandoverList(msg, dateSaved);
            } catch (err) {
                console.error('Error saving handover to DB:', err);
                userStates.delete(sender);
                return await msg.reply(`❌ *Failed to create handover!*\nError: ${err.message || 'Database error occurred.'}`);
            }
        }
    }
}

/**
 * Render Handover List matching goals.txt exact output format with emojis & borders
 */
async function renderHandoverList(msg, dateStr) {
    const [rows] = await db.query('SELECT * FROM handovers WHERE handover_date = ? ORDER BY id ASC', [dateStr]);

    let output = `━━━━━━:📢 Handover LNO pada tanggal ${dateStr} 📢:━━━━━━\n\n`;

    if (rows.length === 0) {
        output += `_Belum ada handover untuk tanggal ${dateStr}._\n\n`;
    } else {
        rows.forEach((item, index) => {
            output += `${index + 1}) ${item.name}\n`;
            if (item.sop_mop_link) output += `\tSOP/MOP : ${item.sop_mop_link}\n`;
            if (item.activity_link) output += `\tLink Activity : ${item.activity_link}\n`;
            if (item.environment) output += `\tEnvironment : ${item.environment}\n`;
            output += `\tPIC : ${item.pic_phone}\n`;
            output += `\tDescription : ${item.description}\n`;
            if (item.teams_link) output += `\tLink Teams : ${item.teams_link}\n`;
            output += `\tWaktu : ${item.shift}\n\n`;
        });
    }

    output += `------------━━━💡 Please review and take action as needed 💡━━━------------`;
    return await msg.reply(output);
}

module.exports = {
    handleHandoverMessage,
    renderHandoverList,
    normalizePicPhone
};
