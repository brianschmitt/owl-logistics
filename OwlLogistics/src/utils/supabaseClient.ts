import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import { Database } from '../types/supabase';
import Config from "react-native-config";

const supabaseAnonKey = Config.SUPABASE_ANON_KEY || 'TODO';
const supabaseUrl = Config.SUPABASE_URL || 'TODO';

console.log('Supabase URL set to:', supabaseUrl);
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)