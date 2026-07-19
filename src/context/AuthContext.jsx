import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

const isPlaceholder = false;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if there is a mock session first
    const savedMockSession = localStorage.getItem('digimarket_mock_session');
    if (savedMockSession) {
      const parsed = JSON.parse(savedMockSession);
      setUser(parsed.user);
      setProfile(parsed.profile);
      setLoading(false);
      return;
    }

    if (isPlaceholder) {
      setLoading(false);
      return;
    }

    // Get initial session from Supabase
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId) => {
    if (isPlaceholder) {
      const mockUsers = JSON.parse(localStorage.getItem('digimarket_mock_users') || '[]');
      const matched = mockUsers.find(u => u.id === userId);
      if (matched) {
        const mockProfile = { id: matched.id, email: matched.email, full_name: matched.fullName, role: matched.role };
        setProfile(mockProfile);
        
        // Update current session storage too
        const mockSession = JSON.parse(localStorage.getItem('digimarket_mock_session') || '{}');
        mockSession.profile = mockProfile;
        localStorage.setItem('digimarket_mock_session', JSON.stringify(mockSession));
      }
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email, password) => {
    // If using placeholder credentials, use mock login flow
    if (isPlaceholder) {
      const mockUsers = JSON.parse(localStorage.getItem('digimarket_mock_users') || '[]');
      const matched = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      
      if (!matched) {
        return { data: { user: null }, error: new Error('Invalid email or password') };
      }

      const mockSessionUser = { id: matched.id, email: matched.email };
      const mockProfile = { id: matched.id, email: matched.email, full_name: matched.fullName, role: matched.role };
      
      setUser(mockSessionUser);
      setProfile(mockProfile);
      localStorage.setItem('digimarket_mock_session', JSON.stringify({ user: mockSessionUser, profile: mockProfile }));
      
      return { data: { user: mockSessionUser }, error: null };
    }

    // Otherwise, sign in with Supabase
    try {
      const result = await supabase.auth.signInWithPassword({ email, password });
      return result;
    } catch (err) {
      return { data: { user: null }, error: err };
    }
  };

  const signUp = async (email, password, fullName, role = 'buyer') => {
    // Prevent registration as admin
    const sanitizedRole = (role === 'seller' || role === 'buyer') ? role : 'buyer';

    // If using placeholder credentials, use mock signup flow
    if (isPlaceholder) {
      const mockUsers = JSON.parse(localStorage.getItem('digimarket_mock_users') || '[]');
      const exists = mockUsers.some(u => u.email.toLowerCase() === email.toLowerCase());
      
      if (exists) {
        throw new Error('User already exists');
      }

      const newId = 'mock-' + Math.random().toString(36).substr(2, 9);
      const newUser = { id: newId, email, password, fullName, role: sanitizedRole };
      mockUsers.push(newUser);
      localStorage.setItem('digimarket_mock_users', JSON.stringify(mockUsers));

      // Auto login after sign up
      const mockSessionUser = { id: newId, email };
      const mockProfile = { id: newId, email, full_name: fullName, role: sanitizedRole };
      setUser(mockSessionUser);
      setProfile(mockProfile);
      localStorage.setItem('digimarket_mock_session', JSON.stringify({ user: mockSessionUser, profile: mockProfile }));

      return { data: { user: mockSessionUser }, error: null };
    }

    // Otherwise, register with Supabase and pass metadata to the database
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: sanitizedRole
        }
      }
    });
    
    if (error) throw error;
    
    // We no longer manually insert into the profiles table here!
    // The database trigger handles it automatically using the options.data we sent above.
    
    return { data, error };
  };

  const signOut = async () => {
    localStorage.removeItem('digimarket_mock_session');
    setUser(null);
    setProfile(null);
    if (!isPlaceholder) {
      return supabase.auth.signOut();
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signUp, signOut, fetchProfile }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
