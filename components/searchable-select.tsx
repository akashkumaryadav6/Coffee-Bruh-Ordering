'use client';

import {useEffect,useId,useRef,useState} from 'react';

export type SearchOption={value:string,label:string};

type Props={
  id:string;
  value:string;
  options:SearchOption[];
  placeholder:string;
  onChange:(value:string)=>void;
};

export default function SearchableSelect({id,value,options,placeholder,onChange}:Props){
  const listId=useId();
  const rootRef=useRef<HTMLDivElement>(null);
  const skipSyncRef=useRef(false);
  const selectedLabel=options.find(option=>option.value===value)?.label||'';
  const [query,setQuery]=useState(selectedLabel);
  const [open,setOpen]=useState(false);
  const [activeIndex,setActiveIndex]=useState(0);
  const filtered=options.filter(option=>option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  useEffect(()=>{
    if(skipSyncRef.current){
      skipSyncRef.current=false;
      return;
    }
    setQuery(selectedLabel);
  },[selectedLabel]);

  useEffect(()=>{
    function closeOutside(event:PointerEvent){
      if(event.target instanceof Node&&!rootRef.current?.contains(event.target))setOpen(false);
    }
    document.addEventListener('pointerdown',closeOutside);
    return()=>document.removeEventListener('pointerdown',closeOutside);
  },[]);

  function choose(option:SearchOption){
    setQuery(option.label);
    setOpen(false);
    onChange(option.value);
  }

  function handleKeyDown(event:React.KeyboardEvent<HTMLInputElement>){
    if(event.key==='ArrowDown'){
      event.preventDefault();
      if(!open){
        setOpen(true);
        setActiveIndex(0);
      }else{
        setActiveIndex(index=>Math.min(index+1,filtered.length-1));
      }
    }else if(event.key==='ArrowUp'){
      event.preventDefault();
      if(!open){
        setOpen(true);
        setActiveIndex(Math.max(filtered.length-1,0));
      }else{
        setActiveIndex(index=>Math.max(index-1,0));
      }
    }else if(event.key==='Escape'){
      setOpen(false);
      event.stopPropagation();
    }else if(event.key==='Enter'&&open&&filtered[activeIndex]){
      event.preventDefault();
      choose(filtered[activeIndex]);
    }
  }

  return <div className="searchSelect" data-open={open} ref={rootRef}>
    <div className="searchSelectInput">
      <input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open&&filtered[activeIndex]?`${listId}-option-${activeIndex}`:undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={query}
        onFocus={()=>setOpen(true)}
        onChange={event=>{
          const next=event.target.value;
          setQuery(next);
          setOpen(true);
          setActiveIndex(0);
          if(value){
            skipSyncRef.current=true;
            onChange('');
          }
        }}
        onKeyDown={handleKeyDown}
      />
      {(query||value)&&<button
        type="button"
        className="searchSelectClear"
        aria-label={`Clear ${id}`}
        onClick={()=>{
          setQuery('');
          setOpen(true);
          setActiveIndex(0);
          onChange('');
          rootRef.current?.querySelector('input')?.focus();
        }}
      >×</button>}
    </div>
    {open&&<ul className="searchSelectOptions" id={listId} role="listbox" aria-label={id}>
      {filtered.length?filtered.map((option,index)=><li
        id={`${listId}-option-${index}`}
        key={option.value}
        role="option"
        aria-selected={option.value===value}
        className={index===activeIndex?'active':''}
        onMouseDown={event=>event.preventDefault()}
        onClick={()=>choose(option)}
      >{option.label}</li>):<li className="searchSelectEmpty">No matching items</li>}
    </ul>}
  </div>;
}
