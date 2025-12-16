const {
    Client,
    GatewayIntentBits,
    Partials,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    Events,
    PermissionsBitField,
    SlashCommandBuilder
} = require("discord.js");
const fs = require("fs");

/* ================== CONFIG ================== */
const TOKEN = "MTQ0ODM2MjMwMzg3ODg1Njg4Nw.Gm_7P9.mookFDiDheKjTfI6ZXN-gI5L6yCyc6e9ueonQU";
const PREFIX = "!";

const STAFF_ROLE = "1448335167050612746";
const SUPPORT_PING = "1448335197861974097";
const STAFF_LOG_CHANNEL = "1448335762935517267";
const GUILD_ID = "1448298426814173297";

/* ================== PRIX ================== */
const DURATIONS = {
    "2w": { label: "2 semaines", price: "1,49 €" },
    "1m": { label: "1 mois", price: "2,29 €" },
    "2m": { label: "2 mois", price: "3,49 €" },
    "3m": { label: "3 mois", price: "5,29 €" },
    "5m": { label: "5 mois", price: "8,49 €" },
    "12m": { label: "12 mois", price: "15,99 €" },
    "life": { label: "Lifetime", price: "33,99 €" }
};

/* ================== DATA ================== */
if (!fs.existsSync("./data")) fs.mkdirSync("./data");
if (!fs.existsSync("./data/bots.json")) fs.writeFileSync("./data/bots.json", "{}");
if (!fs.existsSync("./data/orders.json")) fs.writeFileSync("./data/orders.json", "{}");

const bots = require("./data/bots.json");
const orders = require("./data/orders.json");

const save = (file, data) =>
    fs.writeFileSync(`./data/${file}.json`, JSON.stringify(data, null, 2));

/* ================== CLIENT ================== */
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel]
});

/* ================== READY ================== */
client.once(Events.ClientReady, async () => {
    console.log(`✅ Connecté en tant que ${client.user.tag}`);

    const command = new SlashCommandBuilder()
        .setName("create-bot")
        .setDescription("Commander un bot Nova")
        .addStringOption(o =>
            o.setName("type")
                .setDescription("Type de bot")
                .setRequired(true)
                .addChoices(
                    { name: "🛠 Bot sur mesure", value: "Sur mesure" },
                    { name: "📊 Bot gestion V1", value: "Gestion V1" },
                    { name: "🧰 Tools", value: "Tools" }
                )
        )
        .addStringOption(o =>
            o.setName("nom")
                .setDescription("Nom du bot")
                .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("token")
                .setDescription("Token du bot")
                .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("duree")
                .setDescription("Durée")
                .setRequired(true)
                .addChoices(
                    { name: "2 semaines — 1,49 €", value: "2w" },
                    { name: "1 mois — 2,29 €", value: "1m" },
                    { name: "2 mois — 3,49 €", value: "2m" },
                    { name: "3 mois — 5,29 €", value: "3m" },
                    { name: "5 mois — 8,49 €", value: "5m" },
                    { name: "12 mois — 15,99 €", value: "12m" },
                    { name: "Lifetime — 33,99 €", value: "life" }
                )
        );

    const guild = await client.guilds.fetch(GUILD_ID);
    await guild.commands.create(command);

    console.log("✅ Slash /create-bot enregistrée");
});

/* ================== MESSAGE COMMANDS ================== */
client.on("messageCreate", async (message) => {
    if (message.author.bot || !message.content.startsWith(PREFIX)) return;
    const cmd = message.content.slice(1).toLowerCase();

    if (cmd === "help") {
        message.channel.send({
            embeds: [
                new EmbedBuilder()
                    .setTitle("📘 Nova Manager — Aide")
                    .setColor("#5865F2")
                    .setDescription(
                        "🤖 **/create-bot** → Commander un bot\n" +
                        "📦 **!mybots** → Voir tes bots\n" +
                        "🎫 **!ticket** → Support"
                    )
            ]
        });
    }
});

/* ================== INTERACTIONS ================== */
client.on(Events.InteractionCreate, async (interaction) => {

    if (interaction.isChatInputCommand() && interaction.commandName === "create-bot") {
        const buyer = interaction.user.id;

        orders[buyer] = {
            type: interaction.options.getString("type"),
            name: interaction.options.getString("nom"),
            token: interaction.options.getString("token"),
            duree: interaction.options.getString("duree")
        };

        save("orders", orders);

        const d = DURATIONS[orders[buyer].duree];

        const embed = new EmbedBuilder()
            .setTitle("🤖 Commande NovaBot")
            .setColor("#5865F2")
            .setDescription(
                `👤 Client : <@${buyer}>\n` +
                `📦 Type : **${orders[buyer].type}**\n` +
                `🤖 Nom : **${orders[buyer].name}**\n` +
                `⏳ Durée : **${d.label}**\n` +
                `💰 Prix : **${d.price}**\n\n` +
                "Clique sur **Payé ✅** après paiement."
            );

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel("💳 Payer")
                .setURL("https://paypal.me/novabots")
                .setStyle(ButtonStyle.Link),
            new ButtonBuilder()
                .setCustomId("paid")
                .setLabel("✅ Payé")
                .setStyle(ButtonStyle.Success)
        );

        return interaction.reply({ embeds: [embed], components: [row], flags: 64 });
    }

    if (interaction.isButton() && interaction.customId === "paid") {
        const order = orders[interaction.user.id];
        if (!order) return interaction.reply({ content: "❌ Commande introuvable.", flags: 64 });

        const channel = await interaction.guild.channels.create({
            name: `ticket-${interaction.user.username}`,
            type: 0,
            permissionOverwrites: [
                { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel] },
                { id: STAFF_ROLE, allow: [PermissionsBitField.Flags.ViewChannel] }
            ]
        });

        await channel.send({
            content: `<@${interaction.user.id}> <@&${STAFF_ROLE}>`,
            embeds: [
                new EmbedBuilder()
                    .setTitle("🎫 Ticket — Commande")
                    .setColor("#57F287")
                    .setDescription(
                        `🤖 **${order.name}**\n📦 ${order.type}\n⏳ ${DURATIONS[order.duree].label}`
                    )
            ]
        });

        delete orders[interaction.user.id];
        save("orders", orders);

        interaction.reply({ content: `✅ Ticket créé : ${channel}`, flags: 64 });
    }
});

/* ================== LOGIN ================== */
client.login(TOKEN);
