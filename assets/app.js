/* Shared script for the four main pages (index.html, cold.html, why.html, seen.html).
   Each page only has some of the elements below; anything missing is replaced by a detached
   placeholder, so code for another page runs harmlessly instead of failing. The heavy parts
   (the live map and the simulator) check that their element exists before drawing. */
{
const FALL=44, CHILLY=60; /* 44 and below: falling. 45 to 60: chilly, no sunglasses. Above 60: sunglasses. */
const INAT="https://www.inaturalist.org/projects/are-iguanas-falling";
const CITIES=[
 {n:"Miami",lat:25.76,lon:-80.19,side:"r"},{n:"Fort Lauderdale",lat:26.12,lon:-80.14,side:"r"},
 {n:"West Palm Beach",lat:26.71,lon:-80.05,side:"r"},{n:"Naples",lat:26.14,lon:-81.79,side:"l"},
 {n:"Fort Myers",lat:26.64,lon:-81.87,side:"l"},{n:"Key West",lat:24.56,lon:-81.78,side:"r"},
 {n:"Tampa",lat:27.95,lon:-82.46,side:"l"},{n:"Orlando",lat:28.54,lon:-81.38,side:"r"},
 {n:"Port St. Lucie",lat:27.29,lon:-80.35,side:"r"},
 {n:"Sarasota",lat:27.34,lon:-82.53,side:"l"},{n:"Sebring",lat:27.50,lon:-81.44,side:"t"}];
const SAMPLE=[66,67,65,63,62,72,60,58,62,61,59];
const K=Math.cos(28*Math.PI/180),P=(lo,la)=>[(lo+87.7)*K*55+10,(31.1-la)*55+10];
/* Florida coastline: U.S. Census Bureau 2010 cartographic boundary (1:500,000), in the map projection P above.
   Lake Okeechobee: Natural Earth 1:10m lakes (public domain). Both simplified to 0.1 map units. */
const FL="M264.4,183.9L263.0,184.9L263.0,185.2L263.1,186.3L263.4,186.6L263.4,187.2L263.1,187.5L263.1,188.0L264.0,189.1L263.9,190.3L263.7,190.3L262.0,190.0L259.9,188.8L260.0,188.1L260.6,187.9L261.1,187.2L260.4,186.5L261.0,185.8L260.9,184.2L259.9,182.3L258.8,182.2L257.2,181.4L256.2,180.6L255.7,180.5L253.8,180.8L253.5,182.0L252.8,182.7L251.8,182.9L251.6,183.4L251.8,184.0L252.3,184.4L253.2,184.6L253.5,185.1L254.2,185.3L256.3,185.4L256.0,185.8L256.1,186.5L257.2,187.5L257.7,188.3L257.9,189.1L258.2,189.5L258.3,190.6L257.3,191.6L256.6,192.6L256.2,194.0L256.4,195.5L255.7,196.8L255.1,197.0L253.9,196.7L253.8,197.3L253.1,197.0L252.1,197.1L251.9,197.4L251.7,198.6L251.8,199.0L252.2,199.9L252.9,200.4L252.6,201.1L251.2,201.8L251.0,201.5L250.9,200.5L251.0,196.6L250.9,196.0L250.6,195.3L249.9,194.5L249.4,193.3L248.8,192.4L246.6,190.3L245.7,188.5L245.5,186.8L246.0,184.0L246.4,182.6L246.9,182.9L246.1,185.5L246.4,185.5L247.7,182.7L248.3,179.9L248.3,178.7L248.8,177.4L248.7,174.7L248.9,173.5L248.4,172.1L247.5,172.0L247.7,171.0L248.1,170.2L249.8,168.5L249.7,167.1L249.9,166.5L250.6,166.1L251.2,164.4L251.1,164.0L251.3,162.6L252.0,161.5L252.5,160.3L252.5,158.4L252.9,157.4L253.9,156.6L254.0,156.2L253.8,155.4L254.2,154.9L254.5,153.9L254.4,153.1L254.3,153.0L254.3,151.9L254.4,151.4L254.6,151.3L254.9,150.5L254.7,150.3L254.7,150.0L255.0,148.0L254.6,147.1L254.9,146.2L254.2,146.0L254.0,144.4L254.4,142.9L254.3,142.2L252.2,140.8L252.9,138.9L253.0,138.3L252.8,136.7L252.0,135.9L251.3,133.7L253.4,131.3L253.4,130.7L252.7,129.2L252.4,129.0L251.7,128.1L251.1,126.9L251.0,125.7L249.9,125.9L249.7,125.5L250.2,124.0L249.9,122.5L248.8,121.9L248.9,121.5L247.1,121.3L246.8,120.1L247.9,119.7L248.0,119.4L247.7,118.4L247.7,117.4L246.6,116.8L245.1,116.6L243.7,116.6L242.0,116.2L240.9,116.3L239.5,116.1L238.6,115.6L237.4,117.2L237.3,117.7L236.8,118.1L235.7,118.3L235.5,117.5L234.9,117.1L235.3,115.8L235.1,115.4L234.4,114.7L234.0,113.6L234.6,111.9L234.5,111.5L233.9,110.8L233.0,110.7L232.0,109.9L231.1,109.6L230.4,109.7L230.0,109.5L229.6,107.5L229.7,106.5L228.5,104.9L228.4,103.8L227.7,102.4L226.6,101.7L225.4,101.5L225.0,101.7L223.9,101.4L223.3,100.2L223.1,99.3L222.2,99.3L221.2,98.6L220.9,98.0L220.3,98.0L219.8,97.8L219.6,97.3L218.8,97.1L218.6,93.7L218.6,92.7L218.8,91.8L218.2,88.7L217.1,88.2L216.1,88.3L214.8,87.5L214.8,87.1L214.3,86.5L212.1,85.7L211.3,84.7L210.8,83.6L210.1,83.2L209.8,82.8L209.8,82.3L210.0,81.9L209.8,80.9L209.3,80.0L208.9,79.5L208.2,79.2L207.3,76.8L206.2,76.0L204.9,74.7L201.5,72.8L199.9,71.8L198.0,71.4L197.2,70.6L193.0,68.4L192.9,68.0L190.1,65.9L189.6,65.2L188.5,64.8L186.6,64.9L185.6,65.4L185.1,65.3L184.7,65.4L184.2,65.8L183.6,65.5L182.0,66.5L181.5,66.6L181.0,66.5L180.7,66.3L181.1,65.8L181.2,65.2L180.9,65.4L180.5,65.3L179.7,64.2L179.6,64.6L180.0,65.7L179.8,65.8L178.2,65.8L177.7,65.4L177.7,64.9L177.2,64.8L176.6,65.1L176.4,65.4L176.4,65.9L176.5,66.8L176.2,67.2L175.2,67.3L174.4,66.7L172.2,67.3L171.9,69.1L172.1,71.2L172.2,71.3L172.8,71.4L173.1,72.3L169.1,71.4L168.7,71.5L168.7,72.0L168.5,72.5L168.6,72.6L169.4,72.4L171.0,72.6L173.2,73.5L173.5,74.7L173.0,76.0L172.7,76.2L171.3,76.4L170.0,75.9L169.1,75.8L168.6,75.7L168.1,75.2L167.7,74.4L166.8,74.7L165.7,75.2L164.8,75.1L163.7,75.4L160.4,77.3L158.2,78.9L157.8,79.6L157.2,79.9L156.5,79.8L156.1,79.9L154.2,81.1L153.0,82.1L152.6,82.1L149.7,83.8L149.0,83.9L147.5,84.7L146.9,85.1L146.6,85.8L146.3,85.8L145.9,85.0L147.1,83.0L146.3,82.3L145.8,82.3L145.2,82.4L144.1,84.2L143.7,84.5L142.9,84.7L142.6,85.5L141.4,86.2L139.3,86.4L137.6,86.0L135.2,86.1L132.5,87.0L130.1,87.4L128.5,88.0L127.0,87.9L125.6,88.0L124.4,88.5L124.2,88.8L124.4,89.5L124.0,89.2L122.6,87.1L121.8,84.8L121.0,81.5L120.8,79.9L121.0,78.6L121.4,77.9L122.1,77.6L121.8,78.2L121.4,79.8L121.4,81.4L121.9,83.6L122.8,86.5L123.9,87.8L125.7,87.5L126.0,87.1L126.5,81.7L126.4,81.1L126.0,80.7L125.8,80.3L125.9,79.7L125.7,79.4L124.8,78.8L123.5,76.1L121.4,73.9L120.4,73.3L118.8,72.7L118.3,72.8L117.4,72.6L116.4,72.1L114.8,70.7L111.9,67.4L107.3,65.2L105.7,64.0L103.5,61.9L98.5,58.6L96.3,57.4L92.6,55.6L88.2,53.8L81.7,51.6L78.1,50.5L72.5,49.6L69.7,49.4L68.0,49.5L66.9,49.2L61.8,48.7L56.1,48.9L48.4,50.0L36.4,52.5L34.0,52.8L31.0,53.1L29.6,52.7L23.6,54.2L18.8,55.1L18.8,54.9L22.0,54.0L22.1,53.4L20.5,53.7L19.6,53.6L19.4,53.3L19.5,52.7L19.7,52.4L21.4,52.2L21.7,52.0L22.1,51.5L22.1,50.3L22.7,49.6L22.6,49.0L23.1,48.1L23.5,47.9L24.4,47.9L24.8,47.5L26.0,46.8L26.2,46.3L26.0,45.9L24.6,45.7L23.9,45.3L23.4,44.9L22.8,44.1L23.1,43.2L22.6,42.6L22.3,42.4L22.4,42.2L22.3,41.5L22.8,40.3L23.2,40.0L23.3,39.7L23.7,39.6L23.7,39.1L24.0,39.0L24.1,38.4L24.3,37.5L24.6,37.2L24.8,36.7L24.8,34.7L24.3,33.8L24.2,33.4L23.6,33.1L23.1,32.6L22.6,32.5L22.1,32.0L21.8,32.1L21.3,32.0L20.6,31.1L19.6,30.8L19.1,30.2L18.1,29.6L17.9,28.6L17.5,28.0L17.5,27.7L16.2,26.5L15.7,25.8L14.8,25.4L14.6,24.8L14.1,24.6L14.0,24.3L13.5,23.9L13.6,23.4L13.2,22.9L13.4,22.1L13.8,21.7L13.8,21.1L14.1,20.9L14.5,19.7L15.2,18.2L15.4,17.5L14.9,15.6L29.3,15.6L32.5,15.7L42.1,15.5L67.3,15.9L92.6,15.9L129.3,15.5L141.0,15.5L140.8,16.8L141.1,17.1L141.9,17.3L142.1,17.6L141.9,19.1L142.5,19.4L142.7,20.0L144.3,22.0L144.1,22.5L144.3,23.0L144.3,23.5L144.6,24.2L144.3,24.6L144.2,25.4L144.6,26.2L144.6,26.9L145.1,27.7L145.0,28.4L145.2,28.6L145.3,29.1L145.4,29.2L146.2,29.2L146.6,29.7L146.8,30.2L147.4,30.8L147.7,31.4L177.5,32.9L214.0,35.0L276.4,39.2L275.5,39.9L275.4,41.0L275.8,42.4L277.0,43.8L277.0,44.4L276.7,45.2L276.9,46.1L276.6,46.7L276.6,47.1L276.9,48.4L277.4,49.7L277.9,49.9L278.5,50.7L278.9,50.8L279.8,50.5L281.7,50.2L282.2,50.7L283.9,50.7L284.5,50.5L285.0,49.7L285.1,49.3L284.8,48.3L284.9,47.7L285.2,47.3L285.0,46.6L285.4,45.9L285.7,44.8L285.9,44.4L286.1,42.3L285.9,41.3L286.2,40.2L286.5,39.5L286.0,37.4L285.5,37.1L285.4,36.3L284.9,35.5L284.8,34.8L284.4,34.4L284.4,33.3L285.0,31.6L285.0,31.0L284.7,30.4L284.9,29.3L285.9,29.0L286.2,28.5L285.6,27.4L285.7,27.2L286.4,26.9L287.7,27.8L288.1,27.7L288.6,26.7L288.6,25.5L289.2,25.0L289.8,25.1L290.0,25.4L291.1,25.6L291.5,25.4L291.9,25.3L293.2,26.9L294.0,26.8L294.6,27.2L296.2,27.1L296.9,27.4L297.5,28.3L298.3,27.9L299.1,28.4L299.8,29.3L300.4,29.5L301.6,29.3L301.9,29.7L302.7,29.9L303.0,29.5L303.2,29.4L303.7,29.7L303.7,30.2L304.0,30.5L305.0,30.2L305.4,30.8L305.8,30.9L306.2,30.5L307.6,30.8L308.1,31.1L308.5,31.1L309.1,31.3L309.6,30.7L311.7,30.6L312.4,31.3L313.8,31.5L314.4,31.8L314.6,32.1L313.8,37.4L313.9,40.0L314.3,41.8L313.7,42.8L314.0,43.1L314.7,43.2L315.4,44.0L315.6,47.3L316.1,48.7L316.4,48.6L316.1,49.6L316.1,51.8L316.6,55.4L320.4,72.2L321.0,74.4L321.3,75.2L321.9,76.0L322.2,76.9L322.5,78.3L322.6,80.4L322.9,82.3L323.7,84.8L327.4,95.0L333.1,108.6L337.0,117.4L338.1,119.4L339.9,122.0L341.3,124.9L349.5,138.9L354.0,145.6L356.0,148.3L356.7,151.3L358.4,155.2L358.3,155.7L356.6,156.4L355.4,157.9L354.6,160.5L354.5,162.0L354.6,166.3L355.3,170.7L356.4,175.2L357.3,177.8L359.2,182.1L362.2,188.1L365.3,194.8L366.8,200.2L366.9,200.9L367.9,202.6L368.8,206.6L369.3,208.0L369.7,208.0L371.6,214.6L372.6,216.7L374.6,221.8L376.1,224.9L376.5,226.2L376.2,226.5L377.2,229.4L378.3,231.5L379.4,234.5L381.7,243.2L382.4,246.7L382.4,248.1L382.2,248.1L382.1,248.4L382.3,252.0L382.0,259.2L381.0,266.0L380.0,276.0L379.6,277.7L379.0,282.4L378.8,285.2L378.6,285.7L378.2,291.2L378.1,299.2L377.7,303.0L376.9,304.8L376.5,306.8L376.4,308.9L376.1,308.9L375.3,307.8L375.9,305.8L375.9,305.4L375.5,304.9L375.0,304.5L374.3,304.6L372.8,305.2L372.3,305.7L372.1,306.1L371.8,307.7L371.0,309.6L370.5,310.5L369.5,311.3L369.1,312.9L369.1,313.9L369.3,314.3L368.7,315.8L368.0,316.2L367.4,318.0L367.6,319.9L368.0,321.1L368.4,321.5L368.1,322.2L368.1,323.6L368.4,324.0L368.9,324.1L369.0,324.4L368.9,325.0L367.6,326.9L366.4,327.5L365.8,328.0L365.3,328.9L365.5,329.6L364.8,330.5L364.8,331.6L363.9,331.8L363.6,332.5L362.9,332.5L362.4,332.1L361.5,332.5L360.6,333.1L360.0,333.1L360.0,333.5L360.3,333.9L359.9,334.5L359.3,334.1L359.0,333.6L358.7,333.4L358.0,333.9L358.1,334.6L357.9,334.6L357.0,334.0L356.9,334.1L356.9,334.6L356.6,335.0L356.3,335.0L355.5,334.5L353.9,335.7L353.6,335.4L354.5,335.0L354.5,334.8L354.3,334.6L352.6,335.1L351.9,335.6L352.2,335.7L353.2,335.5L353.1,335.8L352.6,335.9L352.4,336.2L352.3,337.6L351.4,337.9L351.1,337.9L351.0,337.7L352.1,336.6L352.0,336.2L350.9,336.3L351.0,336.0L350.8,336.0L350.1,336.5L350.2,336.8L349.8,337.8L349.1,337.0L348.8,337.1L349.0,337.3L348.9,337.5L347.9,337.7L347.2,337.2L347.2,336.9L346.8,336.7L346.6,336.8L346.7,337.4L346.6,338.0L346.2,338.1L346.0,337.8L346.3,337.3L345.9,336.6L345.5,336.6L345.3,336.9L345.3,337.5L345.0,337.7L344.8,337.0L345.3,336.0L345.2,335.6L344.7,335.5L344.6,335.7L344.8,336.0L344.3,336.4L343.8,336.7L343.6,336.3L343.2,335.9L342.8,335.8L341.4,335.9L340.2,336.6L340.2,337.8L339.4,337.7L338.1,338.1L336.7,338.1L335.4,338.7L334.2,338.4L332.9,338.4L331.5,339.0L330.8,338.5L329.5,337.1L328.9,336.9L328.5,336.5L328.5,335.4L328.2,334.9L327.8,334.1L327.0,333.3L327.1,332.0L327.5,329.6L327.6,329.1L328.0,328.7L328.1,328.0L328.0,327.6L328.6,326.7L328.9,326.6L329.5,326.9L329.7,326.0L329.1,324.6L328.5,324.5L328.1,324.2L328.1,323.5L328.2,323.1L327.2,320.0L326.0,318.8L325.3,317.7L325.2,317.1L325.5,316.1L325.4,315.9L325.2,315.3L324.4,314.8L324.1,314.0L324.0,313.2L323.7,312.6L323.7,311.8L323.0,310.4L321.9,308.9L321.3,307.7L319.4,306.1L319.1,306.1L318.6,305.8L318.7,304.4L317.8,303.0L318.8,302.2L318.2,300.3L317.8,300.2L316.6,299.3L316.2,298.6L315.1,297.9L314.8,297.8L313.9,298.0L313.1,297.7L312.5,297.0L312.3,296.6L310.6,296.9L310.5,296.7L310.5,296.2L310.3,296.0L309.7,295.9L307.0,296.6L305.1,296.2L304.1,296.1L303.1,296.8L302.4,299.0L302.1,298.9L301.9,298.6L300.7,296.1L300.1,295.6L299.8,294.3L299.2,293.3L299.0,292.7L299.0,290.8L298.3,290.2L296.4,285.6L296.1,282.1L295.8,281.0L295.5,277.5L294.9,274.3L294.4,272.5L293.2,269.7L291.6,267.9L291.5,267.6L291.1,267.0L290.5,266.5L288.5,265.3L288.3,264.3L286.9,263.8L286.4,263.9L286.1,263.5L286.4,262.7L285.6,262.3L284.7,261.9L283.5,262.3L283.3,263.4L282.2,263.9L281.7,263.9L281.4,260.8L280.1,255.4L279.5,254.5L278.0,253.0L278.1,252.2L278.4,251.9L280.1,251.8L280.7,252.0L281.6,253.8L282.0,254.0L282.3,253.9L282.7,251.9L283.6,249.7L283.8,247.1L284.1,246.4L283.9,242.3L283.6,242.0L282.4,241.6L282.3,240.6L282.4,239.7L282.8,239.5L283.5,239.5L283.8,239.3L283.7,238.2L283.1,237.8L281.6,237.8L281.1,238.0L280.1,239.6L278.9,239.6L278.6,239.7L278.3,240.1L278.4,241.1L279.2,243.6L279.7,247.1L279.5,247.4L278.4,247.7L278.1,248.0L276.0,248.0L275.5,247.4L275.1,247.9L274.6,248.9L274.2,251.0L274.0,250.6L274.0,248.9L273.7,247.3L272.8,245.0L269.7,240.5L265.2,232.2L264.5,230.0L264.0,229.3L263.6,227.7L260.6,221.5L259.1,220.1L259.2,219.1L257.8,217.0L256.5,215.6L255.6,214.1L254.0,212.2L253.2,211.5L253.2,211.1L252.1,208.0L250.7,206.3L250.6,205.9L250.7,205.8L252.4,206.7L252.3,207.9L252.5,208.1L253.3,208.2L253.5,208.2L253.4,207.6L253.6,207.3L254.0,206.9L255.2,206.7L256.1,205.1L257.1,204.1L257.1,203.3L257.8,202.8L258.4,202.7L259.1,202.0L259.7,200.4L261.8,196.7L262.8,196.0L263.4,195.9L263.6,195.7L263.6,195.1L263.4,194.7L263.6,194.5L264.6,194.1L265.8,193.3L265.7,192.9L266.5,191.8L266.5,191.3L266.9,190.9L267.2,190.8L267.7,189.4L267.3,187.0L266.7,185.9L265.8,185.9L264.8,185.5L264.4,185.5ZM307.1,364.3L307.2,363.7L308.0,362.4L308.3,362.4L309.0,363.0L309.4,363.1L310.2,362.7L310.3,362.0L310.5,361.8L312.2,361.4L312.6,361.8L313.1,361.6L313.4,361.2L313.4,360.0L313.2,359.8L313.5,359.4L314.0,360.1L314.1,360.5L314.4,360.7L314.8,360.2L314.9,359.9L314.5,359.4L314.4,359.2L314.7,359.1L315.8,359.3L316.3,359.6L316.6,360.6L317.9,361.5L319.9,361.9L320.3,363.9L320.9,364.4L320.6,364.7L319.2,365.3L316.2,366.3L315.8,366.2L315.8,365.3L315.3,364.9L314.4,365.0L313.6,365.3L312.5,365.2L312.0,365.0L312.2,364.6L312.0,364.2L311.2,363.9L310.8,364.5L310.5,366.1L310.2,366.4L308.8,366.7L306.1,368.2L303.1,369.0L302.1,369.8L299.8,369.9L297.2,370.4L295.9,370.4L295.8,369.5L296.0,369.2L296.5,369.1L296.4,368.1L296.6,367.7L296.8,367.7L297.0,368.3L297.8,368.3L299.5,368.1L299.9,368.5L300.6,368.2L300.6,367.9L301.1,367.6L301.4,367.6L301.7,367.9L302.0,367.9L303.5,366.6L304.4,366.3L305.5,365.1L305.5,364.7ZM361.4,340.4L362.1,340.6L362.9,339.7L362.9,339.2L362.6,338.4L363.2,338.5L363.3,337.7L363.9,338.0L364.3,337.7L364.7,337.2L365.1,336.1L364.9,334.9L365.1,334.6L366.0,334.1L366.9,333.9L367.5,332.8L367.7,331.5L367.6,331.1L367.3,330.8L366.0,330.0L366.3,329.7L367.4,329.5L367.7,329.8L368.0,329.7L369.7,328.2L369.9,327.6L370.5,326.6L371.4,325.6L371.6,324.6L372.0,323.6L372.9,323.2L373.5,322.6L374.6,319.5L374.8,317.6L375.2,317.0L375.5,317.0L375.5,318.9L375.0,319.7L374.0,322.8L373.1,323.6L372.4,325.6L372.3,326.4L371.8,326.6L371.3,327.6L370.9,327.9L369.9,329.9L366.9,335.0L366.7,335.4L366.9,336.2L365.6,338.3L364.5,339.5L363.1,340.2L362.4,341.3L361.5,341.7L360.9,342.2L359.9,343.4L360.2,343.8L359.9,344.2L357.8,346.0L356.2,348.0L355.4,348.2L354.2,348.9L353.1,350.3L352.0,351.1L352.0,351.5L351.6,351.4L350.4,352.0L349.4,353.0L347.0,354.5L346.7,354.5L347.7,353.7L348.3,353.0L349.0,352.9L349.8,352.1L351.8,351.0L351.9,350.7L352.8,350.2L353.6,349.3L353.7,348.6L355.7,347.4L356.2,347.6L356.8,347.1L357.5,345.5L357.4,344.7L358.5,344.6L359.2,343.9L359.9,342.9L360.6,342.4L361.6,341.2L361.6,340.8L361.2,340.5ZM274.4,251.8L274.4,251.6L274.8,251.6L275.0,252.3L274.8,252.9L276.2,256.0L276.4,257.3L278.2,262.9L278.7,263.6L279.6,264.2L280.4,264.3L281.0,264.5L282.5,265.5L283.1,264.9L283.8,264.6L284.9,265.4L286.0,265.5L286.1,265.6L283.7,267.1L282.8,267.3L282.0,267.1L280.7,266.5L279.6,265.4L278.2,264.6L277.8,263.6L276.8,259.3L276.0,258.0L275.2,255.5L273.8,252.9L274.0,252.1ZM133.5,88.1L134.6,87.7L135.6,87.6L136.6,87.8L137.1,88.2L137.4,88.6L136.7,89.8L136.4,90.7L135.1,90.9L134.2,90.6L132.2,89.0L130.3,88.2L131.0,88.0L132.1,88.0ZM151.9,86.6L154.2,84.9L155.8,83.2L155.9,83.6L155.0,84.7L151.9,87.4L150.9,88.0L146.7,89.6L143.2,91.8L139.4,93.1L138.6,93.2L137.7,92.2L136.4,91.1L136.5,91.0L137.9,92.0L139.2,92.5L140.0,92.7L140.3,92.3L142.7,91.6L144.4,90.5L145.0,89.8L147.8,88.5L150.2,87.7L150.9,87.0ZM339.7,357.5L339.9,358.2L339.6,358.4L338.4,358.3L334.6,360.9L334.2,361.1L333.7,360.5L332.2,361.2L331.7,361.8L331.6,362.4L330.1,362.6L329.3,361.7L329.3,361.5L330.2,361.3L330.6,361.3L332.1,360.7L333.3,359.6L333.6,359.6L334.3,360.2L335.6,359.6L336.0,358.6L336.4,358.9L337.5,358.2ZM246.9,182.5L246.5,182.2L246.6,179.4L246.8,178.8L246.8,178.0L246.2,176.5L246.2,175.3L246.7,175.9L247.3,178.5L247.2,179.8L246.9,180.0L246.9,180.4L247.4,181.5L247.4,182.0L247.2,181.9ZM279.1,370.4L278.7,370.1L278.8,369.5L279.0,369.3L279.2,369.4L279.2,369.9L280.5,370.0L280.9,369.9L281.3,369.5L281.4,369.0L281.4,368.6L281.2,368.4L280.5,368.2L279.8,368.3L279.7,367.9L279.9,367.6L280.6,367.5L281.7,368.0L282.0,368.9L281.9,369.4L281.6,369.9L281.2,370.2ZM157.1,82.7L156.9,82.3L158.4,82.1L160.3,80.9L161.8,79.8L162.0,80.3L161.5,81.1L159.3,82.1ZM320.6,361.2L320.2,360.5L319.4,360.5L318.7,359.9L319.4,359.1L319.6,358.3L319.9,358.8L320.5,358.9L320.9,359.4L320.7,360.4L320.9,361.1ZM346.0,354.3L345.3,355.8L344.0,355.8L342.8,356.3L342.6,356.3L343.6,355.7L345.4,354.1ZM246.0,171.5L245.7,171.5L245.5,171.0L245.4,168.9L245.8,167.8L246.1,167.6L246.1,168.9L245.8,169.7ZM323.2,363.5L323.4,363.3L323.6,363.4L323.5,363.7L321.7,364.5L321.9,364.2L322.7,363.4ZM265.9,188.0L265.5,187.9L265.7,186.9L266.2,186.9L266.2,187.7ZM265.8,190.3L265.4,190.2L265.5,189.3L265.9,189.4ZM246.4,174.6L245.9,174.4L245.9,173.6L246.3,173.3L246.1,173.7L246.1,174.2ZM250.1,203.8L249.7,203.6L249.8,202.4L250.0,202.5L249.9,203.4ZM349.9,351.2L349.7,351.1L350.0,350.5L350.3,351.0ZM340.7,357.0L341.0,357.0L339.9,357.4Z";
const LAKE="M352.0,231.2L353.9,236.7L354.1,238.9L353.8,241.1L353.0,242.9L350.5,245.7L350.2,249.3L349.4,249.8L349.0,249.6L348.4,248.2L348.2,249.1L348.7,252.1L347.9,252.7L346.0,252.0L344.4,251.8L342.7,250.4L340.4,249.3L338.7,247.7L337.0,243.9L336.1,243.3L336.4,242.1L335.9,242.0L334.4,242.5L332.6,241.8L332.0,241.2L332.1,240.3L331.8,239.8L331.6,238.5L331.1,238.0L330.8,238.2L330.4,237.5L330.4,236.8L333.8,235.3L336.5,233.1L337.4,232.7L337.1,232.1L338.9,231.4L339.2,230.3L342.9,226.0L344.2,225.0L345.6,224.7L347.4,225.2L348.3,226.6L350.9,229.3Z";
const keys=[]; /* the Keys are now part of FL */
const _ph={};
const $=id=>document.getElementById(id)||_ph[id]||(_ph[id]=document.createElement(id==="iykyk"||id==="lb"?"dialog":"div"));
const has=id=>!!document.getElementById(id);
/* On "Make it cold!" the cartoon follows the simulator's slider instead of tonight's forecast */
const SIM_SCENE=has("simMap")&&has("scenePanel")&&!has("map");
const level=t=>t<=FALL?"cold":t<=CHILLY?"chilly":"warm";
const col={cold:"#3d8fd1",chilly:"#e0a325",warm:"#ff7a2f"};

let d="";for(let x=-48;x<=60;x+=9){const y=-21*Math.sqrt(Math.max(0,1-(x/66)**2));const h=6+10*(1-Math.abs(x-20)/80);d+=`M${x-4},${y+2}L${x},${y-h}L${x+4},${y+2}Z`;}
$("crest").setAttribute("d",d);$("crestFrost").setAttribute("d",d);
$("flakes").innerHTML=Array.from({length:26},(_,i)=>`<circle cx="${(i*83)%590+5}" cy="${(i*47)%380+10}" r="${2+i%3}"/>`).join("");

/* °F or °C: the visitor's choice, remembered on their device (falls back to °F) */
let UNIT=(()=>{try{return localStorage.getItem("unit")==="C"?"C":"F";}catch(e){return "F";}})();
const num=f=>Math.round(UNIT==="C"?(f-32)*5/9:f),deg=f=>num(f)+"°"+UNIT;
let lastRows=null;
let whatIf=false,zipPlace=null,selCity=null,rasterKey=null,rasterURL="",lastAns=null,live=null,liveNote="map_plain",liveDate="",liveUpdated=null,grid=null,lastLevel=null,sceneT=70,falls=null,fallPts=null,fallHidden=0;
/* Restart a CSS sequence: "no" = sunglasses land, "yes" = zoom, shiver, fall */
function runSeq(kind){
  const b=document.body,had=b.classList.contains("seq-no");
  b.classList.remove("seq-yes","seq-no","seq-chilly","had-shades");void b.offsetWidth;
  if(kind!=="no"&&had)b.classList.add("had-shades");
  b.classList.add("seq-"+kind);
}
/* The iykyk button shows when the forecast says YES, or when the what-if thermometer
   (slider or "Send a cold front") is in the falling zone */
function updIykyk(){const c=shownCity();
  const fc=!!(c&&!c.north&&Math.round(c.min)<=FALL);
  $("iykykRow").hidden=!(fc||sceneT<=FALL);}
function setScene(t,replay,quiet){
  sceneT=t;if($("iykykRow"))updIykyk();
  const L=level(t);document.body.classList.remove("cold","chilly","warm");document.body.classList.add(L);
  if(!quiet){const kind=L==="cold"?"yes":L==="chilly"?"chilly":"no";
    if(kind!==lastAns||(replay&&kind==="yes"))runSeq(kind);
    lastAns=kind;}
  lastLevel=L;
}
/* Daylight or night sky in the cartoon, following the real sun over central Florida
   (solar elevation above -0.833 degrees = sun is up). Checked every minute. */
function sunUp(now){
  const rad=Math.PI/180,lat=27.8,lon=-81.7,d=now/864e5-10957.5; /* days since J2000 */
  const g=(357.529+0.98560028*d)*rad,q=280.459+0.98564736*d;
  const L=(q+1.915*Math.sin(g)+0.020*Math.sin(2*g))*rad,e=(23.439-0.00000036*d)*rad;
  const dec=Math.asin(Math.sin(e)*Math.sin(L));
  const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L));
  const ha=((280.46061837+360.98564736629*d+lon)*rad)-ra;
  const alt=Math.asin(Math.sin(lat*rad)*Math.sin(dec)+Math.cos(lat*rad)*Math.cos(dec)*Math.cos(ha));
  return alt/rad>-0.833;
}
function setDaylight(){document.body.classList.toggle("day",sunUp(Date.now()));}
setDaylight();setInterval(setDaylight,60000);
/* ===== Temperature map =====
   Land is coloured by the forecast overnight low, interpolated (inverse-distance weighting
   in map space) between the daily job's forecast grid in status.json, or between the
   cities if the grid is missing. 44°F and below is one blue class (darker = colder);
   above that a sequential ramp runs from pale cream at 45°F to deep orange at 80°F. */
const COLD_STOPS=[[30,"#163f78"],[37,"#2563ab"],[44,"#3f86d1"]];
const WARM_STOPS=[[45,"#f4eedf"],[50,"#f6dfb0"],[55,"#f4c77c"],[60,"#f1aa58"],[65,"#ea8a3f"],[72,"#d96a2c"],[80,"#b44a1c"]];
const hex2=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* the stop colours as numbers, worked out once (the map paints close to a million pixels) */
const RGB=new Map([...COLD_STOPS,...WARM_STOPS].map(([,h])=>[h,hex2(h)]));
function ramp(st,t){if(t<=st[0][0])return RGB.get(st[0][1]);
  for(let i=1;i<st.length;i++)if(t<=st[i][0]){const[a,ca]=st[i-1],[b,cb]=st[i],f=(t-a)/(b-a),A=RGB.get(ca),B=RGB.get(cb);
    return [Math.round(A[0]+(B[0]-A[0])*f),Math.round(A[1]+(B[1]-A[1])*f),Math.round(A[2]+(B[2]-A[2])*f)];}
  return RGB.get(st[st.length-1][1]);}
const tcol=t=>Math.round(t)<=FALL?ramp(COLD_STOPS,t):ramp(WARM_STOPS,Math.max(45,t));
function idw(pts,x,y){let n=0,d=0;for(const p of pts){const dx=x-p.x,dy=y-p.y,r2=dx*dx+dy*dy;if(r2<1e-6)return p.t;const w=1/(r2*r2/400+r2);n+=w*p.t;d+=w;}return n/d;}
/* Approximate northern limit of green iguanas, traced on iNaturalist observations (lat, lon) */
const RANGE=[[28.14,-83.13],[28.14,-82.92],[28.16,-82.71],[28.21,-82.5],[28.27,-82.29],[28.35,-82.08],[28.49,-81.87],[28.66,-81.66],[28.83,-81.44],[28.98,-81.23],[29.12,-81.02],[29.22,-80.81],[29.29,-80.6]];
function tempField(pts,S){
  const W=545*S,H=400*S,step=3,cols=Math.ceil(W/step)+1,rows=Math.ceil(H/step)+1,T=new Float32Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)T[j*cols+i]=idw(pts,(i*step)/S-10,(j*step)/S);
  return {W,H,step,cols,T};}
const tempImage=pts=>paintField(tempField(pts,2),0);
/* shift: degrees added everywhere (the simulator moves the whole state up or down together) */
function paintField(F,shift){
  const {W,H,step,cols,T}=F;
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const g=cv.getContext("2d"),img=g.createImageData(W,H),cold=new Uint8Array(W*H);
  for(let y=0;y<H;y++){const j=Math.floor(y/step),fy=y/step-j;
    for(let x=0;x<W;x++){const i=Math.floor(x/step),fx=x/step-i,a=j*cols+i;
      const t=shift+T[a]*(1-fx)*(1-fy)+T[a+1]*fx*(1-fy)+T[a+cols]*(1-fx)*fy+T[a+cols+1]*fx*fy;
      const c=tcol(t),k=(y*W+x)*4;img.data[k]=c[0];img.data[k+1]=c[1];img.data[k+2]=c[2];img.data[k+3]=255;cold[y*W+x]=Math.round(t)<=FALL?1:0;}}
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const a=cold[y*W+x];if(a!==cold[y*W+x-1]||a!==cold[(y-1)*W+x])
    for(const[dx,dy]of[[0,0],[1,0],[0,1],[-1,0],[0,-1]]){const k=((y+dy)*W+x+dx)*4;img.data[k]=img.data[k+1]=img.data[k+2]=255;}}
  g.putImageData(img,0,0);return cv.toDataURL();
}
function drawLegendIguanas(){document.querySelectorAll(".legig").forEach(s=>{s.innerHTML=miniIguana(0,0,"warm",false);});}
function drawScale(){
  drawLegendIguanas();
  const lo=30,hi=80,pct=t=>((hi-t)/(hi-lo)*100).toFixed(2)+"%",st=[];
  for(let t=hi;t>=lo;t-=1){const c=tcol(t===45?45:t);st.push(`rgb(${c}) ${pct(t+0.5)} ${pct(t-0.5)}`);}
  $("scaleBar").style.background=`linear-gradient(to bottom,${st.join(",")})`;
  /* the cartoon iguana for each band, level with the middle of its temperatures:
     warm above 60°F, chilly (scarf) 45-60°F, cold (belly-up) 44°F and below */
  $("scaleMoods").innerHTML=[["warm",(CHILLY+1+hi)/2],["chilly",(FALL+1+CHILLY)/2],["cold",(lo+FALL)/2]]
    .map(([m,t])=>`<svg viewBox="-17 -9 34 18" style="top:${pct(t)}">${miniIguana(0,0,m,false)}</svg>`).join("");
  const row=(t,z)=>`<span style="top:${pct(t)}"><b>${num(t)}°</b>${z?` <span class="z">${window.t(z)}</span>`:""}</span>`;
  $("scaleLab").innerHTML=`<span style="top:0;transform:none"><b>°${UNIT}</b></span>`+
    row(72,"zone_bask")+row(60)+row(50,"zone_slug")+
    `<span class="fz" style="top:${pct(44.5)}">↓ ${num(FALL)}° ${window.t("zone_fall")}</span>`+
    `<span class="tim" style="top:${pct(33)}"><span class="z">${window.t("zone_timber")}</span></span>`;
}
function drawDate(){
  const d=liveUpdated?new Date(liveUpdated):new Date();
  try{$("mapdate").textContent=d.toLocaleDateString(window.getLang()==="es"?"es-US":"en-US",{timeZone:"America/New_York",weekday:"short",month:"short",day:"numeric",year:"numeric"});}catch(e){$("mapdate").textContent="";}
}
/* The place whose forecast the page is showing: a ZIP code, else the city picked on the map,
   else the coldest city */
/* Temperature for the cartoon: north of the iguana range it can shiver but never falls */
const sceneTemp=c=>c.north?Math.max(FALL+1,Math.round(c.min)):Math.round(c.min);
function shownCity(){if(!live)return null;if(zipPlace)return zipPlace;return (selCity&&live.find(c=>c.n===selCity))||live.reduce((a,b)=>b.min<a.min?b:a);}
function selectCity(n){
  whatIf=false;
  $("sharePanel").hidden=true;
  if(zipPlace){zipPlace=null;$("zipClear").hidden=true;$("zipMsg").textContent="";selCity=null;}
  selCity=selCity===n?null:n;
  if(window.track)window.track(selCity?"city-"+selCity.toLowerCase().replace(/\s+/g,"-"):"city-all");
  if(!live)return;
  drawMap(live);words();const c=shownCity();setScene(sceneTemp(c));
}
function drawChips(){
  if(!live)return;
  $("citySel").innerHTML=`<option value="">${window.t("city_all")}</option>`+
    (zipPlace?`<option value="__zip">${window.t("zip_opt",{z:zipPlace.zip})} · ${deg(zipPlace.min)}</option>`:"")+
    live.map(c=>`<option value="${c.n}"${selCity===c.n?" selected":""}>${c.n} · ${deg(c.min)}</option>`).join("");
  $("citySel").value=zipPlace?"__zip":selCity||"";
}
$("citySel").addEventListener("change",e=>{const n=e.target.value;if(n==="__zip")return;
  if(n)selectCity(n);else if(zipPlace)clearZip();else if(selCity)selectCity(selCity);});

/* ===== ZIP code forecast =====
   The ZIP is looked up in assets/fl-zips.json (GeoNames postal codes, CC BY 4.0) inside the
   browser; it is never sent anywhere. The low is interpolated from the same forecast grid
   that colours the map, so it always agrees with the map and costs no extra API calls.
   Only if the grid is missing does the page ask Open-Meteo for that one point. */
let ZIPS=null;
const esc2=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function zipMsg(key,vars,err){$("zipMsg").textContent=key?window.t(key,vars):"";$("zipMsg").classList.toggle("err",!!err);}
/* north of the green iguana range line (RANGE) at this longitude? */
function northOfRange(lat,lon){
  const r=RANGE;if(lon<=r[0][1])return lat>r[0][0];if(lon>=r[r.length-1][1])return lat>r[r.length-1][0];
  for(let i=1;i<r.length;i++)if(lon<=r[i][1]){const f=(lon-r[i-1][1])/(r[i][1]-r[i-1][1]);return lat>r[i-1][0]+f*(r[i][0]-r[i-1][0]);}
  return false;
}
let zipFromGrid=true;
async function lowAt(lat,lon){
  const fresh=grid&&grid.length&&liveNote==="map_live";zipFromGrid=!!fresh;
  if(fresh){const[x,y]=P(lon,lat);return idw(grid.map(p=>{const[px,py]=P(p.lon,p.lat);return{x:px,y:py,t:p.min};}),x,y);}
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}${OM_HOURLY}`);
    if(!r.ok)throw 0;return nightLow(await r.json());}
  catch(e){if(!live)throw e;const[x,y]=P(lon,lat);return idw(live.map(c=>{const[px,py]=P(c.lon,c.lat);return{x:px,y:py,t:c.min};}),x,y);}
}
async function lookupZip(z){
  if(!/^\d{5}$/.test(z)){zipMsg("zip_bad",null,true);return;}
  zipMsg("zip_loading",{z});
  try{if(!ZIPS){const r=await fetch("assets/fl-zips.json?v=1");if(!r.ok)throw 0;ZIPS=await r.json();}}
  catch(e){zipMsg("zip_fail",{z},true);return;}
  const hit=ZIPS[z];
  if(!hit){zipMsg("zip_notfl",{z},true);return;}
  const[lat,lon,name]=hit;let t;
  try{t=await lowAt(lat,lon);}catch(e){zipMsg("zip_fail",{z},true);return;}
  zipPlace={n:`${name} (${z})`,sn:name,zip:z,lat,lon,min:Math.round(t*10)/10,north:northOfRange(lat,lon),grid:zipFromGrid};
  selCity=null;whatIf=false;$("zipClear").hidden=false;$("sharePanel").hidden=true;
  if(window.track)window.track("zip-lookup");
  zipStatus();
  if(live){drawMap(live);words();setScene(sceneTemp(zipPlace));}
}
function zipStatus(){if(!zipPlace)return;zipMsg(zipPlace.grid?"zip_ok":"zip_ok_point",{p:zipPlace.n});}
function clearZip(){whatIf=false;$("sharePanel").hidden=true;zipPlace=null;$("zipClear").hidden=true;$("zip").value="";zipMsg("");
  if(live){drawMap(live);words();setScene(sceneTemp(shownCity()));}}
$("zipForm").addEventListener("submit",e=>{e.preventDefault();lookupZip($("zip").value.trim());});
$("zip").addEventListener("input",e=>{const v=e.target.value.replace(/\D/g,"").slice(0,5);if(v!==e.target.value)e.target.value=v;});
$("zipClear").addEventListener("click",clearZip);
$("cityHits").addEventListener("click",e=>{const b=e.target.closest(".cityhit");if(b)selectCity(b.dataset.city);});
/* ZIP pin on the map; its ZIP and low go in a badge under the date (no label clashes) */
/* Tiny version of the cartoon iguana for each city, in the animation's colours:
   warm = green with sunglasses, chilly = muted and sleepy, cold = icy blue and belly-up */
const MOOD={warm:{ig:"#6fb53a",ig2:"#3d7a22",belly:"#c4df82"},chilly:{ig:"#7fae55",ig2:"#456f30",belly:"#cbdc9f"},cold:{ig:"#86b8d8",ig2:"#3a6a8e",belly:"#e2f2fc"}};
const IG_SIL='<path d="M-50,-12 C-90,-12 -125,-6 -160,10 C-166,14 -162,19 -155,17 C-120,7 -90,12 -50,14 Z"/><ellipse cx="0" cy="0" rx="66" ry="21"/><path d="M50,-15 C76,-26 102,-22 114,-9 C121,-2 118,7 108,9 C90,12 70,14 50,14 Z"/><path d="M-30,18 C-36,26 -44,30 -54,30 M40,16 C44,26 50,30 60,30"/>';
const SCARF_MINI='<path d="M48,12 C44,26 50,34 42,48 L58,50 C62,36 58,24 62,14 Z" fill="#c93a3a"/><path d="M38,-20 C48,-26 62,-26 72,-20 L74,18 C62,24 48,24 36,18 Z" fill="#d64545"/><path d="M37,-4 L73,-4" stroke="#f4e6c8" stroke-width="7"/>';
function miniIguana(x,y,mood,sel){
  const c=MOOD[mood],SX=0.115,SY=0.21;
  const flip=mood==="cold"?' rotate(180 -20 2)':'';
  const eye=mood==="warm"?'<rect x="79" y="-20" width="42" height="6" rx="3" fill="#111"/><path d="M80,-17 H103 V-11 C103,-5 99,-2 93,-2 C86,-2 80,-6 80,-11 Z" fill="#141414"/><path d="M106,-17 H119 V-12 C119,-7 117,-4 113,-4 C109,-4 106,-7 106,-12 Z" fill="#141414"/>'
    :mood==="chilly"?'<circle cx="93" cy="-10" r="7" fill="#2b1a0e"/><path d="M84,-12 C87,-20 99,-20 102,-12 Z" fill="'+c.ig2+'"/>'
    :'<path d="M85,-11 C88,-16 98,-16 101,-11" stroke="#2b1a0e" stroke-width="4" fill="none" stroke-linecap="round"/>';
  return `<g class="mini" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${SX},${SY}) translate(20,-2)${flip}">
    <g fill="${sel?"#ff7a2f":"#fff"}" stroke="${sel?"#ff7a2f":"#fff"}" stroke-width="${sel?30:18}" stroke-linejoin="round" stroke-linecap="round">${IG_SIL}</g>
    <path d="M-50,-12 C-90,-12 -125,-6 -160,10 C-166,14 -162,19 -155,17 C-120,7 -90,12 -50,14 Z" fill="${c.ig}"/>
    <path d="M-30,18 C-36,26 -44,30 -54,30 M40,16 C44,26 50,30 60,30" stroke="${c.ig2}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <ellipse cx="0" cy="0" rx="66" ry="21" fill="${c.ig}"/><ellipse cx="2" cy="10" rx="56" ry="9" fill="${c.belly}"/>
    <path d="M50,-15 C76,-26 102,-22 114,-9 C121,-2 118,7 108,9 C90,12 70,14 50,14 Z" fill="${c.ig}"/>${eye}${mood==="chilly"?SCARF_MINI:""}</g>`;
}
function zipPin(){
  $("mapzip").hidden=!zipPlace;
  if(!zipPlace)return "";
  $("mapzip").textContent=`${zipPlace.sn} ${zipPlace.zip} · ${deg(zipPlace.min)}`;
  const[x,y]=P(zipPlace.lon,zipPlace.lat);
  return `<g class="zippin"><path d="M${x},${y} c-6,-9 -10,-13 -10,-19 a10,10 0 1 1 20,0 c0,6 -4,10 -10,19z"/><circle cx="${x}" cy="${y-19}" r="3.5" fill="#fff"/></g>`;}
/* sea, coloured land, coast and the iguana range line: shared by the live map and the simulator */
function mapBody(url,clip){
  const rp=RANGE.map(([la,lo])=>P(lo,la)),rd="M"+rp.map(p=>p.map(v=>v.toFixed(1)).join(",")).join("L"),[rx,ry]=rp[0];
  return `<defs><clipPath id="${clip}"><path d="${FL}"/>${keys.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="2"/>`).join("")}</clipPath></defs>
    <rect x="-10" width="545" height="400" class="sea" rx="12"/>
    <image href="${url}" x="-10" y="0" width="545" height="400" preserveAspectRatio="none" clip-path="url(#${clip})"/>
    <path d="${LAKE}" class="lake"/><path d="${FL}" class="coast"/>${keys.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="2" class="coast"/>`).join("")}
    <path d="${rd}" class="range-halo"/><path d="${rd}" class="range"/>
    <text class="rlab" text-anchor="end" x="${rx-6}" y="${ry-24}"><tspan x="${rx-6}">${window.t("range_l1")}</tspan><tspan x="${rx-6}" dy="14">${window.t("range_l2")}</tspan></text>`;}
function pinsFor(rows,sel){return rows.map(c=>{const[x,y]=P(c.lon,c.lat);const r=c.side==="r",bl=c.side==="t",dy=c.dy||0; /* side: r right, l left, t above */
    return `<g class="city${sel===c.n?" sel":""}" data-city="${c.n}">${miniIguana(x,y,level(Math.round(c.min)),sel===c.n)}
    <text x="${bl?x:r?x+20:x-20}" y="${(bl?y-12:y+4.5)+dy}" text-anchor="${bl?"middle":r?"start":"end"}">${c.n} <tspan class="t">${num(c.min)}°</tspan></text></g>`}).join("");}
function drawMap(rows){
  lastRows=rows;if(!has("map"))return;
  const srcRows=grid&&grid.length?grid:rows;
  if(rasterKey!==srcRows){rasterKey=srcRows;rasterURL=tempImage(srcRows.map(p=>{const[x,y]=P(p.lon,p.lat);return{x,y,t:p.min};}));}
  const url=rasterURL;
  const pins=pinsFor(rows,selCity);lastRows=rows;
  $("map").innerHTML=mapBody(url,"flclip")+pins+zipPin();
  $("maphow").textContent=grid&&grid.length?window.t("map_how",{n:grid.length,z:deg(FALL)}):window.t("map_how_cities",{z:deg(FALL)});
  drawDate();
  /* invisible buttons over each city dot and label, so the map itself is clickable */
  $("cityHits").innerHTML=[...$("map").querySelectorAll(".city")].map(g=>{const b=g.getBBox(),pad=3;
    const x=(b.x-pad+10)/545*100,y=(b.y-pad)/400*100,w=(b.width+2*pad)/545*100,h=(b.height+2*pad)/400*100,n=g.dataset.city;
    return `<button type="button" class="cityhit" data-city="${n}" aria-pressed="${selCity===n}" aria-label="${window.t("city_btn",{c:n})}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;width:${w.toFixed(2)}%;height:${h.toFixed(2)}%"></button>`;}).join("");
  drawChips();
}
/* The big answer: YES (44°F and below), orange NOT YET. (45-55°F), NO (above 55°F) */
function setAnswer(L){const el=$("answer");
  /* one span per word, so a long first word (TODAVÍA) can be laid out on its own line */
  el.innerHTML=window.t(L==="cold"?"yes":L==="chilly"?"notyet":"no").split(" ").map(w=>"<span>"+esc2(w)+"</span>").join(" ");
  el.classList.toggle("notyet",L==="chilly");fitAnswer();}
/* keep the big answer inside its column: shrink it until it fits. If a two-word answer would end up
   much smaller than YES/NO beside the cartoon (Spanish TODAVÍA NO.), switch to the split layout:
   first word across the full width, the rest beside the cartoon underneath */
function fitAnswer(){const el=$("answer"),row=el.parentElement;if(!row)return; /* pages without the big answer get a detached placeholder from $() */
  row.classList.remove("split");el.style.fontSize="";
  const base=parseFloat(getComputedStyle(el).fontSize);let fs=base;
  const over=()=>row.classList.contains("split")?[...el.children].some(s=>s.scrollWidth>s.clientWidth+1):el.scrollWidth>el.clientWidth+1;
  const fit=()=>{while(over()&&fs>36){fs-=4;el.style.fontSize=fs+"px";}};
  fit();
  if(el.classList.contains("notyet")&&el.children.length>1&&fs<base*.75){
    row.classList.add("split");fs=base;el.style.fontSize="";fit();}}
addEventListener("resize",()=>fitAnswer());
if(document.fonts)document.fonts.ready.then(()=>fitAnswer());
function words(){
  if(!live)return;
  const c=shownCity();const t=Math.round(c.min);const L=c.north?"warm":level(t);
  $("qh").textContent=(selCity||zipPlace)?window.t("q_city",{c:c.n}):window.t("q");
  zipStatus();
  updIykyk();
  if(whatIf){ /* the what-if thermometer drives the big answer; the real forecast stays in the line below */
    const W=level(sceneT),real=window.t("wi_real",{a:window.t(L==="cold"?"yes_word":L==="chilly"?"notyet_word":"no_word"),t:t,c:esc2(c.sn||c.n)});
    setAnswer(W);
    $("why").innerHTML=window.t("why_wi_"+W,{t:sceneT,r:real});
  }else{
    setAnswer(L);
    $("why").innerHTML=c.north?window.t("why_north",{c:esc2(c.n),t:deg(c.min)}):window.t("why_"+L,{c:esc2(c.n),t:deg(c.min)});
  }
  if(liveUpdated)liveDate=new Date(liveUpdated).toLocaleString(window.getLang()==="es"?"es":"en",{weekday:"short",hour:"numeric",minute:"2-digit"});
  $("mapcap").textContent=window.t(liveNote,{d:liveDate});
  drawTracker();
  if(falls!==null){$("count").hidden=false;$("countN").textContent=falls;$("countL").textContent=window.t(falls===1?"count_one":"count_many");}
  drawFalls();
}
function show(rows,note){
  live=rows;if(note)liveNote=note;drawMap(rows);words();drawSim();
  $("share").hidden=liveNote==="map_sample";
  const c=shownCity();if(!SIM_SCENE)setScene(sceneTemp(c));
}
/* ===== Reported falls (falls.json, written by the daily job) =====
   The counter and the markers come from the same file, so they always agree.
   Obscured and private iNaturalist records are never in the file; they only add to "hidden". */
const fmtDay=d=>{try{return new Date(d+"T12:00:00").toLocaleDateString(window.getLang()==="es"?"es-US":"en-US",{month:"long",day:"numeric",year:"numeric"});}catch(e){return d;}};
let openPin=null;
function closePop(focusPin){$("pop").hidden=true;if(openPin){openPin.setAttribute("aria-expanded","false");if(focusPin)openPin.focus();}openPin=null;}
function drawFalls(){
  const pts=fallPts||[];
  $("legFall").hidden=!pts.length;
  $("hidnote").hidden=!fallHidden;
  if(fallHidden)$("hidnote").textContent=window.t(fallHidden===1?"falls_hidden_one":"falls_hidden_many",{h:fallHidden});
  closePop(false);
  $("pins").innerHTML=pts.map((f,i)=>{const[x,y]=P(f.lon,f.lat);
    return `<button type="button" class="pin" data-i="${i}" aria-expanded="false" aria-controls="pop" style="left:${((x+10)/545*100).toFixed(2)}%;top:${(y/400*100).toFixed(2)}%" aria-label="${window.t("fall_pin",{d:fmtDay(f.date)})}"></button>`}).join("");
}
$("pins").addEventListener("click",e=>{
  const b=e.target.closest(".pin");if(!b)return;
  if(openPin===b){closePop(true);return;}
  closePop(false);
  const f=fallPts[+b.dataset.i];openPin=b;b.setAttribute("aria-expanded","true");
  $("popD").textContent=fmtDay(f.date);$("popA").href=f.url;
  const pop=$("pop"),W=$("mapwrap").clientWidth,left=b.offsetLeft+22,top=b.offsetTop+22;
  pop.hidden=false;
  pop.style.left=Math.max(0,Math.min(left-pop.offsetWidth/2,W-pop.offsetWidth))+"px";
  pop.style.top=(top>pop.offsetHeight+30?top-pop.offsetHeight-16:top+18)+"px";
  $("popA").focus();
});
$("popX").addEventListener("click",()=>closePop(true));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("pop").hidden)closePop(true);});
async function loadFalls(){
  try{const r=await fetch("falls.json",{cache:"no-store"});if(!r.ok)throw 0;const j=await r.json();
    if(typeof j.count!=="number"||!Array.isArray(j.points))throw 0;
    falls=j.count;fallHidden=Math.max(0,j.count-j.points.length);
    fallPts=j.points.filter(p=>isFinite(p.lat)&&isFinite(p.lon)&&/^https:\/\/www\.inaturalist\.org\//.test(p.url));
    words();drawFalls();return true;
  }catch(e){return false;}
}
/* Same rule as scripts/update_forecast.py: a night runs 6 pm to 10 am Florida time; the forecast is
   the coldest hour of the next two nights, ignoring hours that have already passed. */
const OM_HOURLY="&hourly=temperature_2m&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=3";
function nightLow(loc){
  const nowFL=new Date(Date.now()+loc.utc_offset_seconds*1000).toISOString().slice(0,13)+":00"; /* Florida clock time */
  const nights={};
  loc.hourly.time.forEach((t,i)=>{const v=loc.hourly.temperature_2m[i];if(v==null||t<nowFL)return;
    const h=+t.slice(11,13);let d=t.slice(0,10);
    if(h<10){const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()-1);d=x.toISOString().slice(0,10);}
    else if(h<18)return;
    (nights[d]=nights[d]||[]).push(v);});
  const keys=Object.keys(nights).sort().slice(0,2);
  return Math.min(...keys.map(k=>Math.min(...nights[k])));
}
/* status.json is written once a day; older than this (a missed daily run) counts as stale,
   and the page fetches the forecast directly instead */
const STALE_MS=26*60*60*1000;
async function load(){
  let stale=null;
  try{const r=await fetch("status.json",{cache:"no-store"});if(!r.ok)throw 0;const j=await r.json();
    if(fallPts===null&&j.falls&&typeof j.falls.count==="number")falls=j.falls.count;
    liveUpdated=j.updated;liveDate=new Date(j.updated).toLocaleString(window.getLang()==="es"?"es":"en",{weekday:"short",hour:"numeric",minute:"2-digit"});
    const rows=j.cities.map((c,i)=>({...CITIES[i],...c}));
    const age=Date.now()-Date.parse(j.updated);
    if(!(age<STALE_MS)){stale=rows;throw 0;}
    if(Array.isArray(j.grid))grid=j.grid.filter(p=>isFinite(p.lat)&&isFinite(p.lon)&&isFinite(p.min));
    show(rows,"map_live");return}catch(e){}
  try{const q=`https://api.open-meteo.com/v1/forecast?latitude=${CITIES.map(c=>c.lat)}&longitude=${CITIES.map(c=>c.lon)}${OM_HOURLY}`;
    const r=await fetch(q);if(!r.ok)throw 0;const j=await r.json();
    show(CITIES.map((c,i)=>({...c,min:nightLow(j[i])})),"map_plain");return}catch(e){}
  if(stale){show(stale,"map_stale");return}
  show(CITIES.map((c,i)=>({...c,min:SAMPLE[i]})),"map_sample");
}

/* ===== Share tonight's answer =====
   Always shares the real forecast (live), never the what-if slider value. */
const SITE="https://www.areiguanasfallinginflorida.com/";
/* The shared picture is always the daytime scene (same colours as body.day in home.css) */
const PAL={warm:{"--sky1":"#cdeefc","--sky2":"#4aa3df","--ground":"#5f9a45","--ig":"#6fb53a","--ig2":"#3d7a22","--belly":"#c4df82"},
           chilly:{"--sky1":"#cdeefc","--sky2":"#4aa3df","--ground":"#5f9a45","--ig":"#7fae55","--ig2":"#456f30","--belly":"#cbdc9f"},
           cold:{"--sky1":"#c4d3df","--sky2":"#7590ab","--ground":"#93ada6","--ig":"#86b8d8","--ig2":"#3a6a8e","--belly":"#e2f2fc"}};
function realAnswer(){
  if(!live||liveNote==="map_sample")return null;
  const c=shownCity();const t=Math.round(c.min);
  return {yes:t<=FALL&&!c.north,notyet:!c.north&&t>FALL&&t<=CHILLY,c:c.sn||c.n,t:t,city:!!(selCity||zipPlace)};
}
/* The page's own cartoon scene, frozen in the YES (fallen) or NO (on the branch) pose */
function sceneImage(yes,t){
  const mood=yes?"cold":(t!=null&&t<=CHILLY)?"chilly":"warm";
  const svg=document.querySelector(".scene").cloneNode(true);
  const cx=-58,cy=4; /* same fixed pivot as the CSS fall */
  const ig=svg.querySelector("#ig");ig.removeAttribute("class");
  ig.setAttribute("transform",yes?`translate(-14,229) rotate(180 ${cx} ${cy})`:"");
  svg.querySelector(".lid").setAttribute("opacity",1);
  svg.querySelector(".zzz").setAttribute("opacity",0); /* daytime: the iguana on the branch is awake */
  const gz=svg.querySelector(".groundz");gz.setAttribute("opacity",yes?1:0); /* a fallen one is cold-stunned, "asleep" */
  gz.setAttribute("fill","#e8eefc");gz.setAttribute("font-family","'Archivo Black',sans-serif");
  gz.querySelectorAll("text").forEach(e=>{e.setAttribute("stroke","#2a5d86");e.setAttribute("stroke-width",3);e.setAttribute("paint-order","stroke");});
  svg.querySelector(".flake").setAttribute("opacity",yes?1:0);
  svg.querySelector(".sun").setAttribute("opacity",1);
  svg.querySelector("#cam").removeAttribute("id");
  svg.querySelectorAll(".moon,.stars").forEach(e=>e.remove()); /* daytime picture: sun, no moon or stars */

  const vis=(sel,on)=>svg.querySelectorAll(sel).forEach(e=>e.setAttribute("opacity",on?1:0));
  vis(".shades",mood==="warm");vis(".scarf",mood==="chilly");vis(".frost,.ice",yes);vis(".brow",mood!=="warm");vis(".mouth,.puff,.brrr,.spark",false);
  svg.setAttribute("width",600);svg.setAttribute("height",480);
  let x=new XMLSerializer().serializeToString(svg);
  const pal=PAL[mood];
  x=x.replace(/var\((--[a-z0-9]+)\)/g,(m,k)=>pal[k]||m);
  return new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=bad;
    im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(x);});
}
function wrap(g,text,x,y,maxW,lh){
  const words=text.split(" ");let line="";
  for(const w of words){const test=line?line+" "+w:w;
    if(g.measureText(test).width>maxW&&line){g.fillText(line,x,y);line=w;y+=lh;}else line=test;}
  g.fillText(line,x,y);return y;
}
let logoP=null;
function labLogo(){return logoP||(logoP=new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>{logoP=null;bad();};im.src="assets/stroud-lab-logo.png";}));}
async function makeShareImage(a){
  await document.fonts.ready;
  await Promise.all(['400 100px "Archivo Black"','700 40px Archivo','400 40px Archivo'].map(f=>document.fonts.load(f).catch(()=>{})));
  const W=1080,H=1350,M=72,cv=document.createElement("canvas");cv.width=W;cv.height=H;
  const g=cv.getContext("2d"),ink="#13261d",soft="#3d5246";
  g.fillStyle=a.yes?"#e9f4fb":"#fff6e0";g.fillRect(0,0,W,H);
  g.fillStyle="#ff7a2f";g.fillRect(0,0,W,18);
  g.textBaseline="alphabetic";g.fillStyle=ink;
  g.font='400 58px "Archivo Black", sans-serif';
  wrap(g,window.t("share_q"),M,138,W-2*M,66);
  g.fillStyle=a.yes?"#2f7fc0":a.notyet?"#b86e00":"#2f7d32";
  const word=window.t(a.yes?"yes":a.notyet?"notyet":"no");let bs=270;
  g.font=`400 ${bs}px "Archivo Black", sans-serif`;
  while(g.measureText(word).width>W-2*M+8&&bs>120){bs-=10;g.font=`400 ${bs}px "Archivo Black", sans-serif`;}
  g.fillText(word,M-8,420);
  g.fillStyle=ink;g.font='700 46px Archivo, sans-serif';
  const y=wrap(g,window.t(a.yes?"share_line_yes":a.notyet?"share_line_notyet":a.city?"share_line_no_city":"share_line_no",{c:a.c}),M,500,W-2*M,54);
  g.fillStyle=soft;g.font='400 42px Archivo, sans-serif';
  g.fillText(window.t(a.yes?"share_temp_yes":a.city?"share_temp_city":"share_temp_no",{c:a.c,t:deg(a.t)}),M,y+58);
  const im=await sceneImage(a.yes,a.t);
  const top=y+100,h=Math.min(600,H-150-top),sh=h*600/(W-2*M);
  g.save();g.beginPath();g.roundRect(M,top,W-2*M,h,32);g.clip();
  g.drawImage(im,0,Math.max(0,450-sh),600,sh,M,top,W-2*M,h);g.restore();
  /* Instagram handle on a white tag over the picture, so every repost credits the account */
  {const tag="@iguanasarefalling";g.font='700 34px Archivo, sans-serif';const tw=g.measureText(tag).width,ph=58,pw=tw+40+38,px=M+24,py=top+h-24-ph;
   g.fillStyle="rgba(255,255,255,.94)";g.beginPath();g.roundRect(px,py,pw,ph,29);g.fill();
   g.strokeStyle="#c13584";g.lineWidth=3;g.beginPath();g.roundRect(px+18,py+16,26,26,8);g.stroke();
   g.beginPath();g.arc(px+31,py+29,6.5,0,7);g.stroke();g.fillStyle="#c13584";g.beginPath();g.arc(px+38.5,py+21.5,2,0,7);g.fill();
   g.fillStyle=ink;g.fillText(tag,px+56,py+40);}
  const date=new Date().toLocaleDateString(window.getLang()==="es"?"es-US":"en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
  g.fillStyle=ink;g.font='700 36px Archivo, sans-serif';g.fillText(date,M,H-92);
  g.fillStyle=soft;g.font='400 32px Archivo, sans-serif';g.fillText(SITE.replace("https://","").replace("www.","").replace(/\/$/,""),M,H-46);
  /* Stroud Lab logo, bottom right (same-origin image, so the canvas stays exportable) */
  /* Stroud Lab logo, bottom right: top lines up with the top of the date's letters, bottom with
     the bottom of the web address's letters (same-origin image, so the canvas stays exportable) */
  const addr=SITE.replace("https://","").replace("www.","").replace(/\/$/,"");
  g.font='700 36px Archivo, sans-serif';const dm=g.measureText(date);
  g.font='400 32px Archivo, sans-serif';const um=g.measureText(addr);
  const lTop=H-92-dm.actualBoundingBoxAscent,lBot=H-46+um.actualBoundingBoxDescent;
  try{const logo=await labLogo(),ar=logo.naturalWidth/logo.naturalHeight,room=W-2*M-Math.max(dm.width,um.width)-36;
    let lh=lBot-lTop,lw=lh*ar;
    if(lw>room){lw=room;lh=lw/ar;}               /* long dates (Spanish): shrink and centre on the text block */
    g.drawImage(logo,W-M-lw,lTop+((lBot-lTop)-lh)/2,lw,lh);}catch(e){}
  return new Promise(ok=>cv.toBlob(b=>ok(b),"image/png"));
}
function shareText(a){return window.t(a.yes?"share_text_yes":a.city?"share_text_no_city":"share_text_no",{c:a.c,t:deg(a.t),u:SITE+(window.getLang&&window.getLang()==="es"?"es/":"")});}
let shareURL=null;
async function openPanel(a,blob,keepFocus){
  if(shareURL)URL.revokeObjectURL(shareURL);
  shareURL=URL.createObjectURL(blob);
  $("shareImg").src=shareURL;$("shareDl").href=shareURL;
  $("shareImg").alt=window.t("share_alt",{a:window.t(a.yes?"yes":a.notyet?"notyet":"no"),l:window.t(a.yes?"share_line_yes":a.notyet?"share_line_notyet":a.city?"share_line_no_city":"share_line_no",{c:a.c}),m:window.t(a.yes?"share_temp_yes":a.city?"share_temp_city":"share_temp_no",{c:a.c,t:deg(a.t)})});
  $("shareText").value=shareText(a);$("shareMsg").textContent="";
  $("sharePanel").hidden=false;if(!keepFocus)$("shareH").focus();
}
$("share").addEventListener("click",async()=>{
  const a=realAnswer();if(!a)return;
  const btn=$("share");btn.disabled=true;btn.textContent=window.t("share_making");
  try{
    const blob=await makeShareImage(a);
    if(window.track)window.track("share");
    const file=new File([blob],"are-iguanas-falling.png",{type:"image/png"});
    if(navigator.canShare&&navigator.share&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],text:shareText(a),title:window.t("share_q")});}
      catch(e){if(e.name!=="AbortError")await openPanel(a,blob);}
    }else await openPanel(a,blob);
  }catch(e){$("sharePanel").hidden=false;$("shareMsg").textContent=window.t("share_fail");}
  finally{btn.disabled=false;btn.textContent=window.t("share_btn");}
});
$("shareCopy").addEventListener("click",async()=>{
  const txt=$("shareText").value;
  try{await navigator.clipboard.writeText(txt);$("shareMsg").textContent=window.t("share_copied");}
  catch(e){$("shareText").select();$("shareMsg").textContent=window.t("share_copy_fail");}
});
$("shareClose").addEventListener("click",()=>{$("sharePanel").hidden=true;$("share").focus();});
window.onLangChange(async()=>{const a=realAnswer();if(a&&!$("sharePanel").hidden){try{await openPanel(a,await makeShareImage(a),true);}catch(e){}}});
/* ===== Tracker under the answer: how many cities are in the falling zone, and when the forecast was updated ===== */
function drawTracker(){
  const box=$("tracker");if(!live||liveNote==="map_sample"){box.hidden=true;return;}
  const n=live.filter(c=>!c.north&&Math.round(c.min)<=FALL).length;
  $("trkN").classList.toggle("cold",n>0);
  $("trkN").lastElementChild.textContent=window.t("track_n",{n,m:live.length});
  const u=liveUpdated?new Date(liveUpdated):null;
  $("trkU").hidden=!u;
  if(u)try{$("trkU").lastElementChild.textContent=window.t("track_upd",{d:u.toLocaleString(window.getLang()==="es"?"es-US":"en-US",{timeZone:"America/New_York",weekday:"short",hour:"numeric",minute:"2-digit"})});}catch(e){}
  box.hidden=false;
}
/* ===== Cold-snap simulator =====
   The slider sets tonight's low in Miami; every other place moves up or down by the same
   number of degrees, so north Florida stays colder than Miami, as it is on a real night. */
let simKey=null,simBase=null,simF=null,simCities=null,simQueued=false;
function drawSim(){
  if(!has("simMap"))return;
  const base=live||lastRows;if(!base)return;
  const src=grid&&grid.length?grid:base;
  if(simKey!==src||simBase!==base){simKey=src;simBase=base;const pts=src.map(p=>{const[x,y]=P(p.lon,p.lat);return{x,y,t:p.min};});
    simF=tempField(pts,1);
    /* each city's temperature read from the same field that colours the map, so labels and colours always agree */
    simCities=base.map(c=>{const[x,y]=P(c.lon,c.lat);return{...c,min:src===grid?idw(pts,x,y):c.min};});}
  const t=+$("simT").value,mia=simCities.find(c=>c.n==="Miami")||simCities[0],sh=t-mia.min;
  const rows=simCities.map(c=>({...c,min:c.min+sh}));
  $("simMap").innerHTML=mapBody(paintField(simF,sh),"flclip2")+pinsFor(rows,null);
  const n=rows.filter(c=>Math.round(c.min)<=FALL).length,L=level(t);
  $("simCount").innerHTML=`<b>${window.t("sim_n",{n,m:rows.length})}</b>${window.t("sim_cities")}`;
  const other=UNIT==="C"?Math.round(t)+"°F":Math.round((t-32)*5/9)+"°C";
  $("simTv").innerHTML=`${deg(t)}<small>${other}</small>`;
  $("simctl").classList.toggle("warm",L==="warm");
  [30,FALL,CHILLY,85].forEach((v,i)=>{$("tk"+i).textContent=i===1?window.t("sim_tick_fall",{t:deg(v)}):deg(v);});
  $("simIg").innerHTML=miniIguana(0,0,L,false);
  const st=$("simState");st.className="simstate "+L;st.textContent=window.t("sim_st_"+L);
  $("simWhy").textContent=window.t("sim_why_"+L,{z:deg(FALL),c:deg(CHILLY)});
  $("simIykykRow").hidden=L!=="cold";
  if(SIM_SCENE)setScene(t);
}
$("simT").addEventListener("input",()=>{if(simQueued)return;simQueued=true;requestAnimationFrame(()=>{simQueued=false;drawSim();});});
$("simT").addEventListener("change",()=>{if(window.track)window.track("sim-"+$("simT").value);});
/* ===== °F / °C switch ===== */
function setUnit(u){UNIT=u==="C"?"C":"F";try{localStorage.setItem("unit",UNIT);}catch(e){}
  document.querySelectorAll(".unit button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.unit===UNIT)));
  document.documentElement.dataset.unit=UNIT;
  drawScale();if(live)drawMap(live);words();drawSim();}
document.querySelectorAll(".unit button").forEach(b=>b.addEventListener("click",()=>{setUnit(b.dataset.unit);if(window.track)window.track("unit-"+UNIT);}));
document.querySelectorAll(".unit button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.unit===UNIT)));
window.onLangChange(()=>{drawScale();if(live)drawMap(live);drawSim();});
window.onLangChange(words);
window.applyI18n();
$("why").textContent=window.t("checking");
/* "iykyk": the retro animation (iykyk.html) full screen, starting at the forecast low being shown */
let iyFrom=null;
function openIykyk(t,from){iyFrom=from;$("iykykFrame").src="iykyk.html?t="+Math.max(30,Math.min(85,t));$("iykyk").showModal();$("iykykClose").focus();}
$("iykykBtn").addEventListener("click",()=>{const c=shownCity();
  const fc=c&&!c.north?Math.round(c.min):99;openIykyk(fc<=FALL?fc:38,$("iykykBtn"));});
$("simIykyk").addEventListener("click",()=>openIykyk(+$("simT").value,$("simIykyk")));
$("iykykClose").addEventListener("click",()=>$("iykyk").close());
$("iykyk").addEventListener("close",()=>{$("iykykFrame").src="about:blank";if(iyFrom)iyFrom.focus();});
/* ===== Photo slideshow: photos and captions are listed in assets/photos/slides.js ===== */
(function(){
  const S=(window.SLIDES||[]).filter(x=>x&&x.file);if(!S.length)return;
  const box=$("slideshow"),frame=$("ssFrame"),thumbs=$("ssThumbs"),play=$("ssPlay"),lb=$("lb");
  const enc=f=>encodeURIComponent(f);
  const web=f=>`assets/photos/web/${enc(f)}`,thumb=f=>`assets/photos/thumbs/${enc(f)}`,orig=f=>`assets/photos/${enc(f)}`;
  const es=()=>document.documentElement.lang==="es";
  const cap=x=>(es()?x.es||x.en:x.en||x.es)||"";
  const alt=x=>(es()?x.alt_es||x.alt_en:x.alt_en||x.alt_es)||cap(x);
  const credit=x=>window.t("ss_credit",{who:x.credit||"James Stroud"});
  const fallback=im=>{im.onerror=()=>{im.onerror=null;im.src=orig(im.dataset.f);};};
  const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur=0,timer=null,paused=rm,hover=false;
  const imgs=S.map(x=>{const im=new Image();im.dataset.f=x.file;fallback(im);im.decoding="async";frame.appendChild(im);return im;});
  /* Each photo is 200-560 KB, so load one only when it is shown or next in line, not all of them at once */
  const need=i=>{const im=imgs[(i+S.length)%S.length];if(!im.getAttribute("src"))im.src=web(im.dataset.f);};
  const tb=S.map((x,i)=>{const b=document.createElement("button");b.type="button";const im=new Image();im.dataset.f=x.file;fallback(im);im.loading="lazy";im.alt="";im.src=thumb(x.file);b.appendChild(im);b.onclick=()=>show(i);thumbs.appendChild(b);return b;});
  function label(){
    imgs.forEach((im,i)=>{im.alt=alt(S[i]);im.setAttribute("aria-hidden",i===cur?"false":"true");});
    tb.forEach((b,i)=>b.setAttribute("aria-label",window.t("ss_go",{n:i+1})+": "+alt(S[i])));
    $("ssCap").innerHTML=`${esc2(cap(S[cur]))}<span class="cr">${esc2(credit(S[cur]))}</span>`;
    $("ssN").textContent=window.t("ss_count",{n:cur+1,total:S.length});
    play.setAttribute("aria-label",window.t(paused?"ss_play":"ss_pause"));play.dataset.i18nAria=paused?"ss_play":"ss_pause";
    play.firstElementChild.innerHTML=paused?"&#9654;":"&#10074;&#10074;";
    if(lb.open)lbDraw();
  }
  function show(i){cur=(i+S.length)%S.length;need(cur);need(cur+1);imgs.forEach((im,k)=>im.classList.toggle("on",k===cur));
    tb.forEach((b,k)=>b.setAttribute("aria-current",k===cur?"true":"false"));
    const b=tb[cur];const r=thumbs;if(b.offsetLeft<r.scrollLeft||b.offsetLeft+b.offsetWidth>r.scrollLeft+r.clientWidth)r.scrollLeft=b.offsetLeft-r.clientWidth/2+b.offsetWidth/2;
    label();arm();}
  function arm(){clearTimeout(timer);if(!paused&&!hover&&!lb.open&&S.length>1)timer=setTimeout(()=>show(cur+1),7000);}
  function lbDraw(){const im=$("lbImg");im.dataset.f=S[cur].file;fallback(im);im.src=web(S[cur].file);im.alt=alt(S[cur]);
    $("lbCap").innerHTML=`${esc2(cap(S[cur]))}<span class="cr">${esc2(credit(S[cur]))}</span>`;}
  frame.onclick=()=>{lbDraw();lb.showModal();clearTimeout(timer);};
  lb.addEventListener("close",()=>{arm();frame.focus();});
  lb.addEventListener("click",e=>{if(e.target===lb)lb.close();});
  lb.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")show(cur-1);if(e.key==="ArrowRight")show(cur+1);});
  $("lbPrev").onclick=()=>show(cur-1);$("lbNext").onclick=()=>show(cur+1);$("lbClose").onclick=()=>lb.close();
  $("ssPrev").onclick=()=>show(cur-1);$("ssNext").onclick=()=>show(cur+1);
  play.onclick=()=>{paused=!paused;label();arm();};
  const ss=box.querySelector(".ss");
  ss.addEventListener("mouseenter",()=>{hover=true;arm();});ss.addEventListener("mouseleave",()=>{hover=false;arm();});
  ss.addEventListener("focusin",()=>{hover=true;arm();});ss.addEventListener("focusout",()=>{hover=false;arm();});
  if(S.length<2){$("ssPrev").hidden=$("ssNext").hidden=play.hidden=thumbs.hidden=true;}
  box.hidden=false;show(0);window.onLangChange(label);
})();

drawMap(CITIES.map((c,i)=>({...c,min:SAMPLE[i]})));if(!SIM_SCENE)setScene(70,false,true);drawSim();
loadFalls().then(load).then(()=>{try{const z=new URLSearchParams(location.search).get("zip");if(z){$("zip").value=z.replace(/\D/g,"").slice(0,5);lookupZip($("zip").value);}}catch(e){}});
/* ===== "Did you see one fall?" page: copy the tags, and the Instagram gallery ===== */
(function(){
  if(!has("igGallery"))return;
  const msg=$("igMsg");
  $("igCopy").addEventListener("click",async()=>{const txt="@iguanasarefalling #iguanasarefalling";
    try{await navigator.clipboard.writeText(txt);msg.textContent=window.t("ig_copied");}catch(e){msg.textContent=txt;}});
  const posts=(window.IG_POSTS||[]).filter(u=>/^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?/.test(u));
  if(!posts.length)return;                 /* keep the "Be the first" card */
  $("galEmpty").hidden=true;$("galGate").hidden=false;
  const KEY="igOk";let ok=false;try{ok=localStorage.getItem(KEY)==="1";}catch(e){}
  function show(){
    $("galGate").hidden=true;const g=$("galGrid");g.hidden=false;
    g.innerHTML=posts.map(u=>{const clean=u.split("?")[0].replace(/\/?$/,"/");
      return `<blockquote class="instagram-media" data-instgrm-permalink="${clean}?utm_source=ig_embed" data-instgrm-version="14"><a href="${clean}" rel="noopener">${window.t("gal_view")}</a></blockquote>`;}).join("");
    if(window.instgrm&&window.instgrm.Embeds){window.instgrm.Embeds.process();return;}
    const s=document.createElement("script");s.async=true;s.src="https://www.instagram.com/embed.js";document.body.appendChild(s);
  }
  $("galShow").addEventListener("click",()=>{try{localStorage.setItem(KEY,"1");}catch(e){}show();});
  if(ok)show();
})();

}
