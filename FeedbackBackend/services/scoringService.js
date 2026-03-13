function calculateSUS(answers){

    let total = 0

    answers.forEach((ans,index)=>{

        const score = ans.value

        if(index % 2 === 0){
            total += score - 1
        }else{
            total += 5 - score
        }

    })

    return total * 2.5
}

module.exports = { calculateSUS }