import { supabase } from './supabase';

interface ProgramMetric {
    programName: string;
    planTime: number; // seconds
    actualTime: number; // seconds
}

export const learnFromSheet = async (rows: ProgramMetric[]) => {
    console.log('🧠 Expert System: Starting to learn from', rows.length, 'programs');

    // Process each row sequentially to avoid race conditions on new inserts
    for (const row of rows) {
        if (!row.programName || row.programName === '-' || row.programName.trim() === '') {
            console.log('⏭️  Skipping empty program name');
            continue;
        }

        try {
            // Check if exists
            const { data: existing, error: selectError } = await supabase
                .from('master_programs')
                .select('*')
                .eq('program_name', row.programName)
                .maybeSingle(); // Use maybeSingle instead of single to avoid error on no match

            if (selectError) {
                console.error('Error checking program:', selectError);
                continue;
            }

            if (existing) {
                // UPDATE: Only update metrics if we have actual data
                if (row.actualTime > 0) {
                    // Continuous Learning (Weighted Average)
                    const newCount = existing.history_count + 1;
                    const newAvg = Math.round(
                        ((existing.average_actual_time * existing.history_count) + row.actualTime) / newCount
                    );

                    const { error: updateError } = await supabase.from('master_programs').update({
                        average_actual_time: newAvg,
                        history_count: newCount,
                        last_updated: new Date().toISOString()
                    }).eq('id', existing.id);

                    if (updateError) {
                        console.error('Error updating program:', updateError);
                    } else {
                        console.log(`✅ Updated program: ${row.programName} (count: ${newCount}, avg: ${newAvg}s)`);
                    }
                }
            } else {
                // INSERT: New Knowledge
                console.log(`🆕 Learning new program: ${row.programName}`);
                const { error: insertError } = await supabase.from('master_programs').insert({
                    program_name: row.programName,
                    default_plan_time: row.planTime,
                    average_actual_time: row.actualTime, // might be 0
                    history_count: row.actualTime > 0 ? 1 : 0 // Only count history if we have actuals
                });

                if (insertError) {
                    console.error('Error inserting program:', insertError);
                } else {
                    console.log(`✅ Successfully learned new program: ${row.programName}`);
                }
            }
        } catch (error) {
            console.error('Expert System Learn Error for', row.programName, ':', error);
        }
    }

    console.log('🎓 Expert System: Learning complete');
};

export const learnMachine = async (code: string) => {
    try {
        if (!code || code.trim() === '') {
            console.log('⏭️  Skipping empty machine code');
            return;
        }

        console.log('🔧 Expert System: Checking machine:', code);

        // Check if exists
        const { data, error: selectError } = await supabase
            .from('machines')
            .select('id')
            .eq('code', code)
            .maybeSingle(); // Use maybeSingle to avoid error on no match

        if (selectError) {
            console.error('Error checking machine:', selectError);
            return;
        }

        if (!data) {
            // Auto-create new Machine
            console.log(`🆕 Learning new machine: ${code}`);
            const { error: insertError } = await supabase.from('machines').insert({
                code: code,
                name: code, // Use code as name by default
                model: 'Unknown'
            });

            if (insertError) {
                console.error('Error inserting machine:', insertError);
            } else {
                console.log(`✅ Successfully learned new machine: ${code}`);
            }
        } else {
            console.log(`ℹ️  Machine ${code} already exists`);
        }
    } catch (e) {
        console.error('Expert System Learn Machine Error:', e);
    }
};

export const getSuggestedTime = async (programName: string): Promise<number | null> => {
    try {
        const { data } = await supabase
            .from('master_programs')
            .select('average_actual_time, default_plan_time')
            .eq('program_name', programName)
            .single();

        if (data) {
            // Prefer average actual time if available, else default plan
            return data.average_actual_time || data.default_plan_time;
        }
        return null;
    } catch {
        return null;
    }
};
