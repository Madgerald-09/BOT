// WhatsApp Tag Bot 
// bot.js - WhatsApp Group Tag Bot
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const express = require('express');

// ===== CONFIGURATION =====
const app = express();
const PORT = 3000;
let isReady = false;

// Create WhatsApp client
const client = new Client({
    authStrategy: new LocalAuth({
        clientId: "whatsapp-tag-bot"  // Unique ID for session storage
    }),
    puppeteer: {
        headless: false,  // Show browser window (change to true if on server)
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox'
        ]
    }
});

// ===== BOT FUNCTIONS =====

/**
 * List all groups in terminal
 */
async function listGroupsInTerminal() {
    try {
        const chats = await client.getChats();
        const groups = chats.filter(chat => chat.isGroup);
        
        console.log('\n📁 YOUR WHATSAPP GROUPS:');
        console.log('-'.repeat(50));
        
        if (groups.length === 0) {
            console.log('No groups found. Join some groups first!');
            return;
        }
        
        groups.forEach((group, index) => {
            console.log(`\n${index + 1}. ${group.name}`);
            console.log(`   👥 Members: ${group.participants?.length || 0}`);
            console.log(`   🔑 ID: ${group.id._serialized}`);
            console.log(`   💬 Last message: ${group.lastMessage?.body?.substring(0, 50) || 'No messages'}...`);
        });
        
        console.log('\n' + '='.repeat(50));
        console.log('💡 COMMANDS:');
        console.log('• Type "tag [GROUP_ID]" to tag everyone');
        console.log('• Type "groups" to refresh group list');
        console.log('• Type "help" for more commands');
        console.log('• Open http://localhost:3000 for web interface');
        console.log('='.repeat(50) + '\n');
        
    } catch (error) {
        console.error('❌ Error listing groups:', error.message);
    }
}

/**
 * Tag everyone in a group
 */
async function tagEveryoneInGroup(groupId) {
    try {
        if (!isReady) {
            console.log('❌ Bot is not ready yet. Please wait...');
            return { success: false, message: 'Bot not ready' };
        }

        console.log(`\n🔍 Finding group...`);
        const chat = await client.getChatById(groupId);
        
        if (!chat.isGroup) {
            console.log('❌ This is not a group!');
            return { success: false, message: 'Not a group chat' };
        }

        console.log(`✅ Found: "${chat.name}"`);
        console.log(`👥 Participants: ${chat.participants.length}`);
        
        // Show participants
        console.log('\n📋 Participants list:');
        chat.participants.forEach((p, i) => {
            const name = p.name || p.id.user;
            console.log(`   ${i + 1}. ${name} (${p.id.user})`);
        });
        
        // Ask for confirmation
        console.log(`\n⚠️  You're about to tag ${chat.participants.length} people.`);
        console.log('Continue? (yes/no): ');
        
        // For now, auto-confirm after 3 seconds
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Prepare mentions
        const mentions = [];
        let mentionText = '🚨 ATTENTION EVERYONE! FUCK YOU ALL\n\n';
        
        chat.participants.forEach(participant => {
            const userId = participant.id._serialized;
            const phoneNumber = participant.id.user;
            const name = participant.name || phoneNumber;
            
            mentions.push(userId);
            mentionText += `@${phoneNumber} `;
        });
        
        // Add footer
        mentionText += `\n\n👆 All ${chat.participants.length} members tagged!`;
        
        // Send message
        console.log(`\n🚀 Sending tag message...`);
        await chat.sendMessage(mentionText, {
            mentions: mentions
        });
        
        console.log('✅ Successfully tagged everyone! AH DON FINALLY CREATE MY OWN BOT UNA NO GO SLEEP');
        console.log(`💬 Message sent to: "${chat.name}"`);
        
        return { 
            success: true, 
            message: `Tagged ${chat.participants.length} people in "${chat.name}"` 
        };
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        
        if (error.message.includes('not found')) {
            console.log('💡 Tip: Make sure the group ID is correct');
            console.log('💡 Tip: The bot needs to be in the group');
        }
        
        return { success: false, message: error.message };
    }
}

// ===== WHATSAPP EVENT HANDLERS =====

// Generate QR Code
client.on('qr', (qr) => {
    console.clear();
    console.log('\n' + '='.repeat(50));
    console.log('🤖 WHATSAPP TAG BOT - QR CODE');
    console.log('='.repeat(50) + '\n');
    
    // Generate QR code in terminal
    qrcode.generate(qr, { small: true });
    
    console.log('\n📱 HOW TO SCAN:');
    console.log('1. Open WhatsApp on your phone');
    console.log('2. Tap Menu (3 dots) → Linked Devices');
    console.log('3. Tap "Link a Device"');
    console.log('4. Scan the QR code above');
    console.log('\n' + '='.repeat(50) + '\n');
});

// When client is ready
client.on('ready', () => {
    console.log('\n✅ BOT IS READY!');
    console.log(`👤 Logged in as: ${client.info.pushname}`);
    console.log(`📱 Phone number: ${client.info.wid.user}`);
    isReady = true;
    
    // List groups after 2 seconds
    setTimeout(() => {
        listGroupsInTerminal();
    }, 2000);
});

// When authenticated
client.on('authenticated', () => {
    console.log('\n🔐 SESSION SAVED - You won\'t need to scan QR again!');
});

// When disconnected
client.on('disconnected', (reason) => {
    console.log('\n❌ DISCONNECTED:', reason);
    console.log('🔄 Restart the bot to reconnect');
    isReady = false;
});

// ===== WEB INTERFACE =====

app.use(express.json());

// Simple web interface
app.get('/', (req, res) => {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>WhatsApp Tag Bot</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                margin: 0;
                padding: 20px;
            }
            .container {
                max-width: 800px;
                margin: 0 auto;
                background: white;
                padding: 30px;
                border-radius: 15px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            }
            h1 {
                color: #333;
                text-align: center;
                margin-bottom: 30px;
            }
            .status {
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
                font-weight: bold;
                text-align: center;
            }
            .ready { background: #d4edda; color: #155724; }
            .not-ready { background: #f8d7da; color: #721c24; }
            .control-panel {
                background: #f8f9fa;
                padding: 20px;
                border-radius: 10px;
                margin: 20px 0;
            }
            input[type="text"] {
                width: 100%;
                padding: 12px;
                margin: 10px 0;
                border: 2px solid #ddd;
                border-radius: 6px;
                font-size: 16px;
            }
            button {
                background: #25D366;
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 6px;
                cursor: pointer;
                font-size: 16px;
                font-weight: bold;
                margin: 5px;
                transition: background 0.3s;
            }
            button:hover {
                background: #1da851;
            }
            .instructions {
                background: #e9ecef;
                padding: 20px;
                border-radius: 10px;
                margin-top: 30px;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>🤖 WhatsApp Tag Bot</h1>
            
            <div id="status" class="status not-ready">
                ⏳ Connecting to WhatsApp...
            </div>
            
            <div class="control-panel">
                <h2>🏷️ Tag a Group</h2>
                <input type="text" id="groupId" placeholder="Paste Group ID here (e.g., 1234567890-1234567890@g.us)">
                <button onclick="tagGroup()">🚀 Tag Everyone</button>
                
                <h2>📁 Your Groups</h2>
                <button onclick="listGroups()">🔄 Refresh Groups</button>
                <div id="groupsList"></div>
            </div>
            
            <div class="instructions">
                <h3>📖 How to Use:</h3>
                <ol>
                    <li>Scan QR code in the terminal</li>
                    <li>Wait for "BOT IS READY!" message</li>
                    <li>Refresh this page</li>
                    <li>Copy Group ID from terminal or use buttons below</li>
                    <li>Click "Tag Everyone"</li>
                </ol>
                
                <h3>💡 Terminal Commands:</h3>
                <ul>
                    <li><code>groups</code> - List all groups</li>
                    <li><code>tag [GROUP_ID]</code> - Tag specific group</li>
                    <li><code>help</code> - Show all commands</li>
                </ul>
            </div>
        </div>
        
        <script>
            async function checkStatus() {
                try {
                    const response = await fetch('/status');
                    const data = await response.json();
                    
                    const statusDiv = document.getElementById('status');
                    if (data.ready) {
                        statusDiv.className = 'status ready';
                        statusDiv.innerHTML = '✅ Connected to WhatsApp!';
                        listGroups();
                    } else {
                        statusDiv.className = 'status not-ready';
                        statusDiv.innerHTML = '⏳ Waiting for WhatsApp connection...';
                    }
                } catch (error) {
                    console.error('Status check failed:', error);
                }
            }
            
            async function listGroups() {
                try {
                    const response = await fetch('/groups');
                    const data = await response.json();
                    
                    const groupsDiv = document.getElementById('groupsList');
                    if (data.success && data.groups.length > 0) {
                        let html = '<div style="margin-top: 20px;">';
                        data.groups.forEach(group => {
                            html += \`
                                <div style="background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border: 1px solid #ddd;">
                                    <strong>\${group.name}</strong>
                                    <br>👥 \${group.participants} members
                                    <br><small style="color: #666;">ID: \${group.id}</small>
                                    <br>
                                    <button onclick="useGroupId('\${group.id}')">📋 Use This ID</button>
                                    <button onclick="tagGroup('\${group.id}')">🏷️ Tag This Group</button>
                                </div>
                            \`;
                        });
                        html += '</div>';
                        groupsDiv.innerHTML = html;
                    } else {
                        groupsDiv.innerHTML = '<p>No groups found or bot not ready.</p>';
                    }
                } catch (error) {
                    console.error('Failed to list groups:', error);
                }
            }
            
            function useGroupId(groupId) {
                document.getElementById('groupId').value = groupId;
            }
            
            async function tagGroup(groupId = null) {
                const groupIdInput = groupId || document.getElementById('groupId').value;
                
                if (!groupIdInput) {
                    alert('Please enter a Group ID first');
                    return;
                }
                
                if (!confirm('Are you sure you want to tag everyone in this group?')) {
                    return;
                }
                
                try {
                    const response = await fetch('/tag', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ groupId: groupIdInput })
                    });
                    
                    const result = await response.json();
                    alert(result.message);
                    
                    if (result.success) {
                        document.getElementById('groupId').value = '';
                    }
                } catch (error) {
                    alert('Error: ' + error.message);
                }
            }
            
            // Check status every 3 seconds
            setInterval(checkStatus, 3000);
            checkStatus();
        </script>
    </body>
    </html>
    `;
    res.send(html);
});

// API Endpoints
app.get('/status', (req, res) => {
    res.json({ ready: isReady });
});

app.get('/groups', async (req, res) => {
    if (!isReady) {
        return res.json({ success: false, message: 'Bot not ready' });
    }
    
    try {
        const chats = await client.getChats();
        const groups = chats.filter(chat => chat.isGroup);
        
        const groupList = groups.map(group => ({
            id: group.id._serialized,
            name: group.name,
            participants: group.participants?.length || 0
        }));
        
        res.json({ success: true, groups: groupList });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.post('/tag', async (req, res) => {
    const { groupId } = req.body;
    
    if (!groupId) {
        return res.json({ success: false, message: 'Group ID is required' });
    }
    
    const result = await tagEveryoneInGroup(groupId);
    res.json(result);
});

// ===== START BOT =====

// Initialize WhatsApp client
client.initialize()
    .then(() => {
        console.log('🤖 Initializing WhatsApp bot...');
    })
    .catch(err => {
        console.error('❌ Failed to initialize:', err);
    });

// Start web server
app.listen(PORT, () => {
    console.log(`\n🌐 Web interface: http://localhost:${PORT}`);
    console.log('💡 Open this in your browser to control the bot');
});

// ===== TERMINAL INTERFACE =====

console.log('\n' + '='.repeat(50));
console.log('🚀 WHATSAPP TAG BOT STARTING...');
console.log('='.repeat(50));
console.log('\n📖 Available Terminal Commands:');
console.log('• Type "help" for all commands');
console.log('• Type "groups" to list your groups');
console.log('• Type "tag [GROUP_ID]" to tag everyone');
console.log('• Press Ctrl+C to exit\n');

// Handle terminal input
const readline = require('readline');
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

rl.on('line', async (input) => {
    const command = input.trim().toLowerCase();
    
    if (command === 'help') {
        console.log('\n📖 AVAILABLE COMMANDS:');
        console.log('='.repeat(40));
        console.log('groups           - List all your WhatsApp groups');
        console.log('tag [GROUP_ID]   - Tag everyone in a specific group');
        console.log('status           - Check bot status');
        console.log('clear            - Clear terminal');
        console.log('help             - Show this help menu');
        console.log('exit             - Exit the bot');
        console.log('='.repeat(40) + '\n');
    }
    else if (command === 'groups') {
        if (!isReady) {
            console.log('❌ Bot not ready yet. Please wait...');
            return;
        }
        await listGroupsInTerminal();
    }
    else if (command === 'status') {
        console.log(`\n📊 BOT STATUS:`);
        console.log(`• Ready: ${isReady ? '✅ Yes' : '❌ No'}`);
        console.log(`• Web interface: http://localhost:${PORT}`);
        console.log(`• Session saved: ✅ Yes\n`);
    }
    else if (command === 'clear') {
        console.clear();
    }
    else if (command.startsWith('tag ')) {
        const groupId = input.substring(4).trim();
        if (!groupId) {
            console.log('❌ Usage: tag [GROUP_ID]');
            console.log('💡 Example: tag 1234567890-1234567890@g.us');
            return;
        }
        await tagEveryoneInGroup(groupId);
    }
    else if (command === 'exit') {
        console.log('\n👋 Closing bot... Goodbye!');
        rl.close();
        process.exit(0);
    }
    else if (command) {
        console.log(`❌ Unknown command: "${command}"`);
        console.log('💡 Type "help" for available commands');
    }
});