import pg from 'pg';
import cloudinary from 'cloudinary';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '../.env');
const result = dotenv.config({ path: envPath });
if (result.error) {
    console.error("❌ Failed to load .env file from:", envPath);
} else {
    console.log("✅ Loaded .env file from:", envPath);
}

const { Client } = pg;
console.log("🔗 Connecting to:", process.env.DATABASE_URL?.split('@')[1] || "UNDEFINED");

// Cloudinary config
cloudinary.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function cleanupDuplicates() {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    console.log("✅ Database connected");

    try {
        // 1. Find duplicate groups (same title and file_size)
        const res = await client.query(`
      SELECT title, file_size, COUNT(*) 
      FROM media 
      WHERE type = 'image'
      GROUP BY title, file_size 
      HAVING COUNT(*) > 1
    `);

        console.log(`🔍 Found ${res.rows.length} duplicate groups.`);

        for (const group of res.rows) {
            const { title, file_size } = group;
            console.log(`\n📦 Processing group: "${title}" (${file_size} bytes)`);

            // 2. Get all records in this group
            const recordsRes = await client.query(
                "SELECT id, url, public_id, post_id, created_at FROM media WHERE title = $1 AND file_size = $2 AND type = 'image' ORDER BY created_at ASC",
                [title, file_size]
            );
            const records = recordsRes.rows;

            // 3. Identify the "Master" record
            // Priority: 1. Has post_id, 2. Used as featured_image_url somewhere, 3. Oldest
            let master = records.find(r => r.post_id !== null);

            // If none have post_id, check if any URL is used as featured_image_url
            if (!master) {
                for (const r of records) {
                    const usedRes = await client.query("SELECT id FROM posts WHERE featured_image_url = $1 LIMIT 1", [r.url]);
                    if (usedRes.rows.length > 0) {
                        master = r;
                        break;
                    }
                }
            }

            // Fallback to oldest
            if (!master) master = records[0];

            console.log(`🌟 Master record identified: ${master.id} (${master.url})`);

            // 4. Handle duplicates
            const duplicates = records.filter(r => r.id !== master.id);

            for (const dup of duplicates) {
                console.log(`   🗑️ Handling duplicate: ${dup.id} (${dup.url})`);

                // Update posts using this duplicate URL as featured_image_url
                const updatePostsRes = await client.query(
                    "UPDATE posts SET featured_image_url = $1 WHERE featured_image_url = $2",
                    [master.url, dup.url]
                );
                if (updatePostsRes.rowCount > 0) {
                    console.log(`      ✅ Updated ${updatePostsRes.rowCount} posts to use Master URL.`);
                }

                // If duplicate has a post_id, it shouldn't happen if we prioritized correctly, 
                // but let's be safe and clear it or move it? 
                // Actually if a post belongs to this ID, we should probably delete it since we moved the URL.
                // Wait, post_id in media table is a backlink.
                if (dup.post_id) {
                    console.log(`      ⚠️ Duplicate was linked to post ${dup.post_id}.`);
                }

                // 5. Delete from Cloudinary
                if (dup.public_id && dup.url.includes('res.cloudinary.com')) {
                    try {
                        await cloudinary.v2.uploader.destroy(`pi-labs-media/${dup.public_id}`);
                        console.log(`      ✅ Deleted from Cloudinary: ${dup.public_id}`);
                    } catch (e) {
                        console.warn(`      ❌ Cloudinary delete failed: ${e.message}`);
                    }
                }

                // 6. Delete from Database
                await client.query("DELETE FROM media WHERE id = $1", [dup.id]);
                console.log(`      ✅ Deleted from Database.`);
            }
        }

        console.log("\n✨ Cleanup finished successfully.");

    } catch (err) {
        console.error("\n❌ Cleanup failed:", err);
    } finally {
        await client.end();
    }
}

cleanupDuplicates();
