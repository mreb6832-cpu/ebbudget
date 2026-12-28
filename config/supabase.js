
(() => {
  window.EBBUDGET = window.EBBUDGET || {};

  if (window.EBBUDGET.supabase || window.EBBUDGET.supabaseLoading) {
    return;
  }

  const SUPABASE_URL =
    "https://dqwfxhkfjsbcdymigizy.supabase.co";

  const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_VDm6OSje6tX6D-e8vwKHew_Psl35zfs";

  window.EBBUDGET.supabaseLoading = import(
    "https://esm.sh/@supabase/supabase-js@2"
  )
    .then(({ createClient }) => {
      const client = createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      );

      window.EBBUDGET.supabase = client;

      console.log("EBBUDGET Supabase connected.");

      return client;
    })
    .catch(error => {
      console.error("Supabase connection failed:", error);
      window.EBBUDGET.supabaseLoading = null;
      throw error;
    });
})();
