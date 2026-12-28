
(async () => {
  const SUPABASE_URL =
    "https://dqwfxhkfjsbcdymigizy.supabase.co";

  const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_VDm6OSje6tX6D-e8vwKHew_Psl35zfs";

  try {
    const { createClient } = await import(
      "https://esm.sh/@supabase/supabase-js@2"
    );

    window.EBBUDGET = window.EBBUDGET || {};

    window.EBBUDGET.supabase = createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );

    console.log("EBBUDGET Supabase connected!");
  } catch (error) {
    console.error("Supabase connection failed:", error);
  }
})();
