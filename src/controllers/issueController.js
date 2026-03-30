import cloudinary from '../config/cloudinary.js';
import db from '../config/database.js';

// Helper function to transform issues with proxy URLs.  We must
// emit a fully-qualified URL so that clients running on a different
// domain (e.g. frontend on Vercel) hit the backend host instead of
// trying to fetch `/api/...` from the frontend origin.
//
// The environment variable used for the base can be either BACKEND_URL
// (already present in `.env.example`) or BASE_URL; we support both for
// backwards compatibility.
// Example in production:
//   BACKEND_URL=https://filhaal.onrender.com
const transformIssuePdfUrl = (issue) => {
  if (issue.id) {
    // pick whichever variable is defined, prefer BACKEND_URL
    const raw = process.env.BACKEND_URL || process.env.BASE_URL || '';
    const base = raw.replace(/\/$/, '');
    return {
      ...issue,
      pdf_url: `${base}/api/issues/pdf-proxy/${issue.id}`
    };
  }
  return issue;
};

// Upload Issue PDF
export const uploadIssue = async (req, res) => {
  try {
    const { year, month, title, description } = req.body;
    const userId = req.user.id;

    // Validate admin role
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Only admins can upload issues' });
    }

    // Validate required fields
    if (!year || !month || !title || !req.file) {
      return res.status(400).json({
        message: 'Year, month, title, and PDF file are required'
      });
    }

    // Validate month
    if (month < 1 || month > 12) {
      return res.status(400).json({ message: 'Month must be between 1 and 12' });
    }

    // Validate file type
    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ message: 'Only PDF files are allowed' });
    }

    // Check how many issues already exist for this year-month combo
    const countResult = await db.query(
      'SELECT count(*) FROM issues WHERE year = $1 AND month = $2',
      [year, month]
    );
    const existingCount = parseInt(countResult.rows[0].count);

    if (existingCount >= 5) {
      return res.status(400).json({
        message: 'Maximum limit of 5 PDFs reached for this month. Please delete an existing one to upload a new one.'
      });
    }

    // Create new issue
    const buffer = req.file.buffer;
    console.log(`📤 Uploading PDF to Cloudinary (Issue ${existingCount + 1}/5):`, {
      fileSize: buffer.length,
      mimetype: req.file.mimetype,
      originalname: req.file.originalname,
      uploadConfig: {
        resource_type: 'raw',
        folder: 'issues',
        public_id: `issue_${year}_${month}_${Date.now()}`,
        attachment: false,
        tags: ['issue', `${year}_${month}`]
      }
    });

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'raw',
          type: 'upload',
          access_mode: 'public',
          folder: 'issues',
          public_id: `issue_${year}_${month}_${Date.now()}`,
          format: 'pdf',
          attachment: false,
          invalidate: true,
          tags: ['issue', `${year}_${month}`]
        },
        (error, result) => {
          if (error) {
            console.error(`❌ Upload failed:`, error);
            reject(error);
          } else {
            console.log(`✅ Upload successful:`, result);
            resolve(result);
          }
        }
      );
      stream.end(buffer);
    });

    const cloudinaryUrl = uploadResult.secure_url;
    console.log(`📤 Upload Result:`, {
      public_id: uploadResult.public_id,
      secure_url: uploadResult.secure_url,
      resource_type: uploadResult.resource_type
    });

    // Ensure pdf_public_id ends with .pdf
    const pdfPublicId = uploadResult.public_id.endsWith('.pdf') ? uploadResult.public_id : `${uploadResult.public_id}.pdf`;

    const result = await db.query(
      'INSERT INTO issues (year, month, title, description, pdf_url, pdf_public_id, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [year, month, title, description || null, cloudinaryUrl, pdfPublicId, userId]
    );

    return res.status(201).json({
      message: 'Issue uploaded successfully',
      issue: result.rows[0]
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Error uploading issue', error: error.message });
  }
};

// Get Issues by Year and Month
export const getIssuesByYearMonth = async (req, res) => {
  try {
    const { year, month } = req.query;

    let query = 'SELECT * FROM issues WHERE 1=1';
    const params = [];

    if (year) {
      params.push(year);
      query += ` AND year = $${params.length}`;
    }

    if (month) {
      params.push(month);
      query += ` AND month = $${params.length}`;
    }

    query += ' ORDER BY year DESC, month DESC';

    const result = await db.query(query, params);

    const transformedIssues = result.rows.map(transformIssuePdfUrl);
    console.log('Transformed issues:', transformedIssues.map(i => ({ title: i.title, pdf_url: i.pdf_url, pdf_public_id: i.pdf_public_id })));


    res.status(200).json({
      message: 'Issues retrieved successfully',
      issues: transformedIssues
    });
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ message: 'Error fetching issues', error: error.message });
  }
};

// Get Single Issue
export const getIssueById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query('SELECT * FROM issues WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    res.status(200).json({
      message: 'Issue retrieved successfully',
      issue: transformIssuePdfUrl(result.rows[0])
    });
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ message: 'Error fetching issue', error: error.message });
  }
};

// Get PDF File (Proxy from Cloudinary with server-side auth)
export const getPdfFile = async (req, res) => {
  try {
    let { publicId } = req.params;
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

    // Decode the publicId (it comes URL-encoded from the route)
    publicId = decodeURIComponent(publicId);

    console.log(`📄 PDF Request: publicId=${publicId}, cloudName=${cloudName}`);

    // Build Cloudinary URL - publicId includes the version-based path
    // BUT if publicId is just "issues/issue_...", we need to get the version from somewhere
    // For now, we'll try to get it from the database or use a generic approach

    // Try fetching with the public_id as-is (no version in URL)
    let pdfUrl = `https://res.cloudinary.com/${cloudName}/raw/upload/${publicId}`;
    console.log(`🔗 Attempting fetch from: ${pdfUrl}`);

    let response = await fetch(pdfUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    });

    console.log(`✅ Response status: ${response.status}`);

    if (!response.ok) {
      console.error(`❌ Cloudinary error: ${response.status} ${response.statusText}`);
      return res.status(404).json({ message: 'PDF not found', status: response.status, publicId, url: pdfUrl });
    }

    const buffer = await response.arrayBuffer();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="document.pdf"');
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(Buffer.from(buffer));
    console.log(`✅ PDF sent to client, size: ${buffer.byteLength} bytes`);
  } catch (error) {
    console.error('❌ PDF proxy error:', error);
    res.status(500).json({ message: 'Error fetching PDF', error: error.message });
  }
};

export const getPdfFileById = async (req, res) => {
  try {
    const { issueId } = req.params;
    console.log(`📄 PDF Proxy Request: ${issueId}`);

    const result = await db.query(
      'SELECT pdf_url, pdf_public_id FROM issues WHERE id = $1',
      [issueId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    const { pdf_url, pdf_public_id } = result.rows[0];

    // Step 1: Try direct fetch from the stored URL (it has the version number)
    let response = await fetch(pdf_url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    console.log(`Direct fetch attempt (${pdf_url}): ${response.status}`);

    // Step 2: If direct fetch fails, try generating a signed URL
    if (!response.ok && pdf_public_id) {
      console.log(`⚠️ Direct fetch failed (${response.status}), trying signed URL for ${pdf_public_id}...`);
      try {
        const timestamp = Math.floor(Date.now() / 1000);
        // Use private_download_url for more reliable signing of raw resources
        const signedUrl = cloudinary.utils.private_download_url(pdf_public_id, '', {
          resource_type: 'raw',
          type: 'upload',
          expires_at: timestamp + 3600
        });

        console.log(`🔗 Generated signed URL`);
        response = await fetch(signedUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        console.log(`Signed URL status: ${response.status}`);
      } catch (signErr) {
        console.error('❌ Signed URL generation failed:', signErr.message);
      }
    }

    if (!response.ok) {
      console.error(`❌ All proxy attempts failed for issue ${issueId}`);
      return res.status(response.status || 502).json({
        message: 'PDF currently unavailable on Cloudinary',
        status: response.status
      });
    }

    const buffer = await response.arrayBuffer();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="document.pdf"');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.send(Buffer.from(buffer));
    console.log(`✅ PDF proxied successfully (${buffer.byteLength} bytes)`);
  } catch (error) {
    console.error('❌ Error in getPdfFileById:', error);
    res.status(500).json({ message: 'Internal server error in PDF proxy' });
  }
};

// Get All Years with Issues
export const getYearsWithIssues = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT DISTINCT year FROM issues ORDER BY year DESC'
    );

    res.status(200).json({
      message: 'Years retrieved successfully',
      years: result.rows.map(row => row.year)
    });
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ message: 'Error fetching years', error: error.message });
  }
};

// Update Issue Metadata (Title & Description only)
export const updateIssueMeta = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description } = req.body;
    const userId = req.user.id;

    // Validate admin role
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Only admins can update issues' });
    }

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const result = await db.query(
      'UPDATE issues SET title = $1, description = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
      [title, description || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    res.status(200).json({
      message: 'Issue updated successfully',
      issue: result.rows[0]
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ message: 'Error updating issue', error: error.message });
  }
};

// Delete Issue
export const deleteIssue = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate admin role
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Only admins can delete issues' });
    }

    // Get issue to retrieve PDF public ID
    const issueResult = await db.query('SELECT * FROM issues WHERE id = $1', [id]);

    if (issueResult.rows.length === 0) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    const issue = issueResult.rows[0];

    // Delete PDF from Cloudinary
    if (issue.pdf_public_id) {
      try {
        await cloudinary.api.delete_resources([issue.pdf_public_id], {
          resource_type: 'raw'
        });
      } catch (error) {
        console.error('Error deleting PDF from Cloudinary:', error);
      }
    }

    // Delete from database
    await db.query('DELETE FROM issues WHERE id = $1', [id]);

    res.status(200).json({ message: 'Issue deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ message: 'Error deleting issue', error: error.message });
  }
};
