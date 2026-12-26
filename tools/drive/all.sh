# every step for the cars named: python (Blender) -> first cut -> soft shade -> three sizes
cd /root/bl; for k in "$@"; do ( if [ $k = lim ]; then python3 lim.py > nc_$k.log 2>&1; else python3 newcar.py $k > nc_$k.log 2>&1; fi; case $k in
p911) B='{"b_paint":52000,"b_gloss":15000,"b_chrome":11000,"b_glass":3000,"b_black":4000,"b_drl":2000,"b_red":2600,"w_chrome":5000,"w_gloss":3000,"w_tire":1800,"w_caliper":1000}';;
con) B='{"b_paint":26000,"b_gloss":11000,"b_black":9000,"b_inner":9000,"b_glass":4000,"w_rim":6000,"w_caliper":1200}';;
gt) B='{"b_paint":52000,"b_gloss":16000,"b_black":8000,"b_satin":4000,"b_chrome":9000,"b_clear":3000,"b_drl":1600,"b_inner":12000,"b_ltgrey":2500,"b_red":2400,"b_glass":3500,"w_disc":1500,"w_black":600,"w_caliper":900,"w_tire":3000,"w_rim":6500,"v_disc":1500,"v_black":600,"v_caliper":900,"v_tire":3000,"v_rim":6500}';;
lim) B='{"b_paint":70000,"b_glass":3500,"b_chrome":26000,"b_gloss":11000,"b_black":5000,"b_clear":1600,"b_red":1200,"b_tail":1600,"b_drl":1600,"b_brake":600}';;
g63) B='{"b_paint":60000,"b_gloss":16000,"b_black":9000,"b_clear":3000}';;
*) B='{"d":1000000}';; esac
(cd /root/web; node --max-old-space-size=6000 pre.mjs $k "$B" | tail -1); python3 bake.py $k > bk_$k.log 2>&1; grep -h BAKED bk_$k.log; (cd /root/web; node cars3.mjs $k | grep verts | cut -c1-40) ) & done; wait
