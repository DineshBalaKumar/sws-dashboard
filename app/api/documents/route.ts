import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

// GET Handler: Retrieve all tracked system file instances from documents layer
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('documents') // Fixed from 'files' to 'documents'
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST Handler: Form multi-part file pipeline parser simulation logic
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'Payload missing file buffer instance data' }, { status: 400 });
    }

    // Step 1: Format human-readable file size (e.g., "2.4 MB" or "45 KB")
    const bytes = file.size;
    let formattedSize = `${bytes} B`;
    if (bytes >= 1024 * 1024) {
      formattedSize = `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    } else if (bytes >= 1024) {
      formattedSize = `${(bytes / 1024).toFixed(0)} KB`;
    }

    // Step 2: Push catalog meta mapping indices into documents table
    const { data: fileRecord, error: dbError } = await supabase
      .from('documents') // Fixed from 'files' to 'documents'
      .insert({
        name: file.name,
        size: formattedSize, // Saves structured text matching your table setup
        status: 'Processed' // Capitalized to match expected dashboard states
      })
      .select()
      .single();

    if (dbError) throw dbError;

    // Step 3: Trigger individual transaction persistent log updates inside Notification Center registers
    await supabase
      .from('notifications')
      .insert({
        message: `Successfully processed compliance document: ${file.name}`,
        type: 'upload' // Changed to 'upload' to match backend middleware routing strings
      });

    return NextResponse.json(fileRecord);
  } catch (err: any) {
    console.error("Server API Crash Details:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}