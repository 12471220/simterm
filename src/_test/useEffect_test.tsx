import { useEffect, useState } from "react"

export function use_effect_test() {
    // state实际是向react注册，由它管理的变量
    const [vvv, setvvv]=useState<number>(0)
    useEffect(()=>{
        console.log('hello ue',vvv)
        // 监听的值只能是被react管理的变量
    }, [vvv])

    function handle_click() {
        return setvvv(vvv=>vvv+1)
    }

    return (
        <div>
            <input type="text" 
                value={vvv}
                readOnly
            />
            <button onClick={handle_click}>Click Me</button>
        </div>
    )
}