//ACA FALTA CODIGO
buttonAddCard.addEvent
    popupCard.open();
});

async function getUserInfo() {
    try {
        const cards = await api.getCards();

        const cardSection = new Section({
            items: cards,
            renderer: (item) => {
                const card = new Card(item, "#card-template");
                cardElement = (card.getElement);
            },
        });
    } catch (error) {
        console.error(error);
    } finally {
        console.log("Peticion a la API Finalizada");
    }
}

loadCards();