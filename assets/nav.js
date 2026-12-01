/* Phones: the "For journalists" / "Who are we?" / °F-°C links fold into a menu button. */
(function(){
  var btn=document.getElementById("menuBtn"),links=document.getElementById("navLinks");
  if(!btn||!links)return;
  function set(open){btn.setAttribute("aria-expanded",String(open));document.body.classList.toggle("menu-open",open);}
  btn.addEventListener("click",function(e){e.stopPropagation();set(btn.getAttribute("aria-expanded")!=="true");});
  document.addEventListener("click",function(e){if(!links.contains(e.target)&&e.target!==btn)set(false);});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&btn.getAttribute("aria-expanded")==="true"){set(false);btn.focus();}});
})();
