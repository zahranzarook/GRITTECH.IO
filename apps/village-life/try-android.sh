#!/bin/bash
# Used by .github/workflows/village-android.yml: opens the release app on the emulator, plays a little and takes pictures.
# Fails when the app crashes or closes.
export PATH="$ANDROID_HOME/platform-tools:$PATH"; mkdir -p shots; n=0
shot() { n=$((n+1)); adb exec-out screencap -p > "shots/$n-$1.png"; }
alive() { adb shell pidof "$PKG" > /dev/null || { echo "The app is not running ($1)"; adb logcat -d -b crash | tail -60; adb logcat -d > shots/log.txt; exit 1; }; }
adb shell wm size 540x1200; adb shell wm density 210; sleep 5        # the emulator draws without a graphics chip; a full-size picture is so slow that the phone gives up on touches
size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); W=${size%x*}; H=${size#*x}; echo "screen $W x $H"
tap() { local x=$((W*$1/1000)) y=$((H*$2/1000)); adb shell input swipe $x $y $((x+4)) $((y+4)) ${3:-180}; }          # in thousandths of the screen; a finger's length, the emulator drops quicker ones. A busy emulator can swallow one, so every step is tried a few times
adb shell settings put system show_touches 1; adb shell settings put secure immersive_mode_confirmations confirmed        # else the phone's own "Viewing full screen" note covers the game
adb install -r /tmp/app.apk; adb logcat -c; adb shell am start -W -n "$PKG/.MainActivity"
sleep 15; shot start; sleep 45; shot menu; alive menu
if [ -n "$ADS" ]; then          # the build with Google's test ads (try-ads.js): banner in the menu, banner under a result, full-screen ad after it, menu again
  [ "$APP" = village-life ] && { adb shell am start -a android.intent.action.VIEW -d "'villagelife://score?c=TESTER-ABC234'"; sleep 50; shot cricketmenu; }
  for n in 1 2 3 4 5 6 7 8 9; do sleep 12; shot ad$n; done; alive ads; adb shell input keyevent BACK; sleep 8; shot closed; alive closed
  tap 500 560 300; sleep 25; shot tapped; adb shell input keyevent BACK; sleep 5
else
if [ "$APP" = village-cricket ]; then adb shell input keyevent BACK; sleep 5; shot asked; for d in 200 400; do tap 750 595 $d; sleep 6; shot pick$d; tap 720 560 $d; sleep 35; shot ground$d; done; for d in 120 250 400 700 1000; do tap 330 690 $d; sleep 9; done; shot match; sleep 60; shot later; alive match; else for d in 120 300 500 900; do tap 400 870 $d; sleep 8; shot play$d; tap 500 750 $d; sleep 12; done; sleep 30; shot world; tap 860 860; sleep 15; shot later; alive world; fi
fi
adb shell input keyevent BACK; sleep 5; shot back
adb shell input keyevent HOME; sleep 3; adb shell am start -n "$PKG/.MainActivity"; sleep 40; shot again; alive again; 
# the website's "Open the app with my score" button: once with the app open, once with it closed
LINK="${APP/-/}://score?c=TESTER-ABC234"; adb shell am start -a android.intent.action.VIEW -d "'$LINK'"; sleep 30; shot linkopen; alive link
adb shell am force-stop "$PKG"; sleep 2; adb shell am start -a android.intent.action.VIEW -d "'$LINK'"; sleep 60; shot linkclosed; alive coldlink
echo "crashes:"; adb logcat -d -b crash | head -20
adb logcat -d | grep -iE "$PKG|chromium|Capacitor|AndroidRuntime|billing" | grep -iE " E |error|exception|fatal" | head -40
adb logcat -d > shots/log.txt; echo "still running"

# one small sheet of the pictures in the log, for whoever can't download the artifact
command -v montage > /dev/null || sudo apt-get install -y -qq imagemagick > /dev/null 2>&1
montage shots/*.png -tile 8x -geometry 300x+6+6 -background '#888' -quality 60 /tmp/sheet.jpg && { echo SHEET-START; base64 -w 200 /tmp/sheet.jpg; echo SHEET-END; }
exit 0
