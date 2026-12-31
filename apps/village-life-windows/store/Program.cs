// Asks the Microsoft Store about the one add-on of the game, and buys it. Started by main.js inside the installed package, so the Store
// knows which app is asking. Answers with one line of JSON: {"price":"$2.99","owned":false,"status":""}
//   VillageStore.exe look villagelife_all_kit      the price in this country, and whether it is bought
//   VillageStore.exe buy  villagelife_all_kit      opens the Store's own purchase window
//   VillageStore.exe new  villagelife_app          whether the Store has a newer version of the game: "status":"new"
using System;
using System.Drawing;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Windows.Services.Store;

[ComImport, Guid("3E68D4BD-7135-4D10-8018-9FB6D9F33FA1"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IInitializeWithWindow { void Initialize(IntPtr hwnd); }

static class Program {
  static string Q(string s) => "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " ") + "\"";

  static async Task<string> Run(string what, string id, IntPtr window) {
    string price = "", status = ""; bool owned = false;
    try {
      var store = StoreContext.GetDefault(); ((IInitializeWithWindow)(object)store).Initialize(window);
      if (what == "new") return "{\"price\":\"\",\"owned\":false,\"status\":" + Q((await store.GetAppAndOptionalStorePackageUpdatesAsync()).Count > 0 ? "new" : "none") + "}";
      var found = await store.GetAssociatedStoreProductsAsync(new[] { "Durable" });
      var item = found.Products.Values.FirstOrDefault(p => p.InAppOfferToken == id);
      if (item == null) status = found.ExtendedError == null ? "none" : "0x" + found.ExtendedError.HResult.ToString("X8");
      else { price = item.Price.FormattedPrice; owned = item.IsInUserCollection; }
      if (!owned) owned = (await store.GetAppLicenseAsync()).AddOnLicenses.Values.Any(l => l.InAppOfferToken == id && l.IsActive);
      if (what == "buy" && item != null && !owned) {
        var got = await item.RequestPurchaseAsync(); status = got.Status.ToString();
        owned = got.Status == StorePurchaseStatus.Succeeded || got.Status == StorePurchaseStatus.AlreadyPurchased;
      }
    } catch (Exception e) { status = "0x" + e.HResult.ToString("X8"); }
    return "{\"price\":" + Q(price) + ",\"owned\":" + (owned ? "true" : "false") + ",\"status\":" + Q(status) + "}";
  }

  [STAThread] static void Main(string[] a) {
    if (a.Length != 2) return;
    // the Store's window needs one of ours to stand on: one point in the middle of the screen, without a place on the taskbar
    var f = new Form { FormBorderStyle = FormBorderStyle.None, ShowInTaskbar = false, StartPosition = FormStartPosition.CenterScreen, Size = new Size(1, 1), MinimumSize = new Size(1, 1), Opacity = 0, Text = "Village Life", TopMost = a[0] == "buy" };
    f.Shown += async (s, e) => { if (a[0] == "buy") f.Activate(); Console.Out.Write(await Run(a[0], a[1], f.Handle)); Console.Out.Flush(); f.Close(); };
    if (a[0] != "buy") f.StartPosition = FormStartPosition.Manual; f.Location = a[0] == "buy" ? f.Location : new Point(-50, -50);
    Application.Run(f);
  }
}
